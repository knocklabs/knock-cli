import { Args, Flags } from "@oclif/core";
import { AxiosResponse } from "axios";
import * as fs from "fs-extra";

import BaseCommand from "@/lib/base-command";
import * as CustomFlags from "@/lib/helpers/flag";
import {
  addQueryParam,
  buildFields,
  buildQueryString,
  fieldsToQuery,
  formatBody,
  HTTP_METHODS,
  HttpMethod,
  MAPI_VERSION_PREFIX,
  mapiBaseUrl,
  MapiInputError,
  mergeQueryParams,
  orderFieldInputs,
  parseHeaders,
  QueryParams,
  QueryValue,
  readAllStdin,
  redactHeaders,
  resolveMapiPath,
  resolveMethod,
  splitKeyValue,
} from "@/lib/helpers/mapi";
import { AnyObj } from "@/lib/helpers/object.isomorphic";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import {
  branchHandling,
  isDestructiveOperation,
  isDestructiveRequest,
  isEnvironmentScoped,
  loadSpec,
  MapiOperation,
  MapiSpec,
  matchOperation,
  matchOperations,
  specCache,
} from "@/lib/mapi-spec";

const DEFAULT_MAX_PAGES = 50;

const isTruthyParam = (value: QueryValue | undefined): boolean =>
  (Array.isArray(value) ? value : [value]).some(
    (v) => v === "true" || v === "1",
  );
const QUICK_SPEC_TIMEOUT_MS = 5000;

type PaginatedBody = {
  entries: unknown[];
  page_info: { after?: string | null; before?: string | null } & AnyObj;
};

const isOk = (resp: AxiosResponse): boolean =>
  resp.status >= 200 && resp.status < 300;

const isPaginated = (data: unknown): data is PaginatedBody =>
  typeof data === "object" &&
  data !== null &&
  Array.isArray((data as AnyObj).entries) &&
  typeof (data as AnyObj).page_info === "object" &&
  (data as AnyObj).page_info !== null;

export type MapiRequest = {
  method: HttpMethod;
  subpath: string;
  params: QueryParams;
  data?: unknown;
  headers: Record<string, string>;
};

// Wraps a string in single quotes for POSIX shells.
const shellQuote = (value: string): string =>
  `'${value.replace(/'/g, "'\\''")}'`;

export default class Mapi extends BaseCommand<typeof Mapi> {
  // The spec operation this request matched, when the spec could be loaded.
  private operation?: MapiOperation;

  // --describe only reads the public spec and --curl sends nothing, so both
  // work before `knock login`.
  protected requiresAuth = !this.argv.some((arg) =>
    ["--describe", "--curl"].includes(arg),
  );

  // Whether the branch and environment params came from the .knockbranch file,
  // rather than from flags, the path or -p.
  private scopeFromFile = false;

  static summary = "Send a request to any Knock management API endpoint.";

  static description = `
Sends an authenticated request to the management API and prints the JSON
response. It uses the same login, service token, environment and branch as
every other command, so it reaches endpoints that don't have a dedicated
command yet.

<path> is relative to /v1, for example /tags or /sources/stripe/logs. A
leading /v1 is accepted. The path can't leave /v1.

The method defaults to GET, or POST when you pass a body with --field,
--raw-field or --input. On GET, fields are sent as query params.

--field (-F) parses true, false, null and integers, and reads @file or @-
(stdin). --raw-field (-f) always sends a string. Nested keys use name[key],
and name[] appends to an array.

The response body goes to stdout, pretty-printed in a terminal. The command
exits 1 for any non-2xx response. --paginate follows page_info.after on list
endpoints and prints every entry in one list.

Deletes, archives, one-way actions (commit, promote, revert, send, run,
cancel, discard, reset) and writes with commit=true ask for confirmation
first. Pass --force to skip it,
for example in CI.

Run \`knock mapi list\` to see every endpoint, and add --describe to a request
to see its params without sending it.

The branch and environment in .knockbranch are used only when you pass
neither, as a flag or as a query param. They aren't sent to endpoints that
don't take a branch.
`.trim();

  static examples = [
    "<%= config.bin %> <%= command.id %> /tags",
    "<%= config.bin %> <%= command.id %> /sources/stripe/logs --environment production -p event=invoice.paid",
    "<%= config.bin %> <%= command.id %> /sources/stripe/events --environment development --paginate",
    "<%= config.bin %> <%= command.id %> /tags/beta -X PUT -f tag[description]='Beta features'",
    "<%= config.bin %> <%= command.id %> /templates/preview -X POST --environment development --input preview.json",
    "<%= config.bin %> <%= command.id %> /webhooks/wh_123 -X DELETE --environment development --force",
    "<%= config.bin %> <%= command.id %> /sources/stripe/rehearse --environment development --input event.json --curl",
  ];

  static args = {
    path: Args.string({
      required: true,
      description: "The management API path, relative to /v1 (e.g. /tags).",
    }),
  };

  static flags = {
    method: Flags.string({
      char: "X",
      summary:
        "The HTTP method. Defaults to GET, or POST when a body is given.",
      options: [...HTTP_METHODS, ...HTTP_METHODS.map((m) => m.toLowerCase())],
    }),
    field: Flags.string({
      char: "F",
      summary:
        "A typed body field as key=value. Parses true, false, null and integers; @file and @- read a file or stdin.",
      multiple: true,
    }),
    "raw-field": Flags.string({
      char: "f",
      summary: "A string body field as key=value.",
      multiple: true,
    }),
    input: Flags.string({
      summary: "Read the JSON request body from a file, or - for stdin.",
      exclusive: ["field", "raw-field"],
    }),
    param: Flags.string({
      char: "p",
      summary: "A query param as key=value. Repeat for more.",
      multiple: true,
    }),
    header: Flags.string({
      char: "H",
      summary: 'An extra request header as "Name: value".',
      multiple: true,
    }),
    environment: Flags.string({
      summary:
        "Sent as the environment query param. When omitted, the account's default environment is used.",
      default: CustomFlags.environmentFromFile,
    }),
    branch: CustomFlags.branch,
    include: Flags.boolean({
      char: "i",
      summary: "Print the response status and headers before the body.",
    }),
    raw: Flags.boolean({
      summary: "Print compact JSON, even in a terminal.",
    }),
    json: Flags.boolean({
      summary:
        "Print only the response body, as compact JSON, for scripts. Same as --raw, and can't be combined with --include.",
      exclusive: ["include"],
    }),
    silent: Flags.boolean({
      summary: "Print nothing. The exit code says whether the request worked.",
      exclusive: ["include", "verbose"],
    }),
    verbose: Flags.boolean({
      summary:
        "Print the request and response details to stderr, with the token redacted.",
    }),
    "dry-run": Flags.boolean({
      summary: "Print the request that would be sent, without sending it.",
    }),
    curl: Flags.boolean({
      summary:
        "Print the request as a curl command, without sending it. The token is left as $KNOCK_SERVICE_TOKEN.",
      exclusive: ["dry-run", "paginate"],
    }),
    force: Flags.boolean({
      summary: "Skip the confirmation prompt for destructive requests.",
    }),
    paginate: Flags.boolean({
      summary:
        "Follow page_info.after to fetch every page, and print one combined list of entries. GET only.",
    }),
    "max-pages": Flags.integer({
      summary: `The most pages --paginate fetches. Defaults to ${DEFAULT_MAX_PAGES}.`,
      min: 1,
      dependsOn: ["paginate"],
    }),
    describe: Flags.boolean({
      summary:
        "Show what the API spec says about this endpoint (params, body, scope), without sending anything.",
    }),
    refresh: Flags.boolean({
      summary: "Fetch the API spec again instead of using the cached copy.",
    }),
    limit: Flags.integer({
      summary: "Sent as the limit query param: the page size.",
      min: 1,
    }),
  };

  async run(): Promise<void> {
    const { flags } = this.props;
    if (flags.describe) {
      await this.describe();
      return;
    }

    const req = await this.buildRequest();
    await this.matchSpec(req);

    if (flags.curl) {
      this.log(this.toCurl(req));
      return;
    }

    if (flags["dry-run"]) {
      this.printDryRun(req);
      return;
    }

    if (this.needsConfirmation(req) && !flags.force) {
      const confirmed = await promptToConfirm(this.confirmMessage(req), {
        requireInteractive: true,
      });
      if (!confirmed) this.error("Request cancelled.");
    }

    const resp = flags.paginate
      ? await this.sendAllPages(req)
      : await this.send(req);

    this.printResponse(resp);

    if (!isOk(resp)) {
      if (!flags.silent) {
        this.logToStderr(`${req.method} ${req.subpath} → ${resp.status}`);
      }

      this.exit(1);
    }
  }

  private async send(req: MapiRequest): Promise<AxiosResponse> {
    try {
      return await this.sendOrThrow(req);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.error(`Request failed: ${message}`);
    }
  }

  // Like send, but a network failure throws the raw error, so pagination can
  // keep what it already fetched.
  private async sendOrThrow(req: MapiRequest): Promise<AxiosResponse> {
    const { flags } = this.props;
    if (flags.verbose) this.printRequest(req);

    const showSpinner = !flags.silent && Boolean(process.stderr.isTTY);
    if (showSpinner) spinner.start(`‣ ${req.method} ${req.subpath}`);

    let resp: AxiosResponse;
    try {
      resp = await this.apiV1.mapiRequest(req);
    } catch (error) {
      if (showSpinner) spinner.stop("failed");
      throw error;
    }

    if (showSpinner) spinner.stop();
    if (flags.verbose) this.printResponseMeta(resp);

    return resp;
  }

  /*
   * Follows page_info.after until it runs out, or until --max-pages, and
   * returns one response whose body holds every entry, plus any other
   * top-level fields from the first page. The page_info is the last page's,
   * so a stopped run shows the cursor to carry on from.
   *
   * If a later page fails, the entries fetched so far are still printed, the
   * failure goes to stderr with the cursor to retry from, and the command
   * exits 1.
   */
  private async sendAllPages(req: MapiRequest): Promise<AxiosResponse> {
    const { flags } = this.props;
    const maxPages = flags["max-pages"] ?? DEFAULT_MAX_PAGES;

    const first = await this.send(req);
    if (!isOk(first)) return first;

    if (!isPaginated(first.data)) {
      if (!flags.silent) {
        this.logToStderr(
          "‣ The response has no entries and page_info, so --paginate had nothing to follow.",
        );
      }

      return first;
    }

    const entries: unknown[] = [...first.data.entries];
    let pageInfo = first.data.page_info;
    let last = first;
    let pages = 1;
    let failure: string | undefined;

    const combined = (): AxiosResponse => {
      // Size headers describe one page, not the combined body.
      const headers = { ...last.headers };
      delete headers["content-length"];

      return {
        ...last,
        headers,
        data: { ...first.data, entries, page_info: pageInfo },
      } as AxiosResponse;
    };

    while (pageInfo.after && pages < maxPages) {
      const cursor = pageInfo.after;
      const params: QueryParams = { ...req.params, after: cursor };

      let resp: AxiosResponse;
      try {
        // Pages depend on the cursor from the one before.
        // eslint-disable-next-line no-await-in-loop
        resp = await this.sendOrThrow({ ...req, params });
      } catch (error) {
        failure = `the request failed: ${(error as Error).message}`;
        break;
      }

      if (!isOk(resp)) {
        failure = `it returned ${resp.status}: ${formatBody(resp.data, false)}`;
        break;
      }

      if (!isPaginated(resp.data)) {
        failure = "it had no entries and page_info";
        break;
      }

      entries.push(...resp.data.entries);
      pageInfo = resp.data.page_info;
      last = resp;
      pages++;

      if (pageInfo.after === cursor) {
        if (!flags.silent) {
          this.logToStderr(
            `‣ Stopped after ${pages} pages: page_info.after didn't move past ${cursor}.`,
          );
        }

        return combined();
      }
    }

    if (failure) {
      if (!flags.silent) {
        this.logToStderr(
          `‣ Page ${pages + 1} failed, so the output has the ${
            entries.length
          } entries from the first ${pages} pages. ${failure}`,
        );
        this.logToStderr(
          `‣ To carry on, run the command again with after=${pageInfo.after} (in place of any after you passed).`,
        );
      }

      this.printResponse(combined());
      this.exit(1);
    }

    if (pageInfo.after && !flags.silent) {
      const limit =
        flags["max-pages"] === undefined
          ? `the default limit of ${DEFAULT_MAX_PAGES} pages; raise it with --max-pages`
          : `--max-pages ${maxPages}`;
      this.logToStderr(
        `‣ Stopped after ${pages} pages (${limit}). To carry on, run the command again with after=${pageInfo.after} (in place of any after you passed).`,
      );
    }

    return combined();
  }

  /*
   * Turns args and flags into the request to send. Throws a readable error
   * for anything invalid, before any network call.
   */
  async buildRequest(): Promise<MapiRequest> {
    const { args, flags } = this.props;

    try {
      const { subpath, query } = resolveMapiPath(
        args.path,
        this.sessionContext.apiOrigin,
      );

      const params: QueryParams = { ...query };
      for (const input of flags.param ?? []) {
        const [key, value] = splitKeyValue(input, "--param");
        addQueryParam(params, key, value);
      }

      const fieldInputs = orderFieldInputs(
        this.argv,
        flags.field ?? [],
        flags["raw-field"] ?? [],
      );
      const fields =
        fieldInputs.length > 0 ? await buildFields(fieldInputs) : undefined;
      const inputBody =
        flags.input === undefined
          ? undefined
          : await this.readInput(flags.input);

      const hasBody = fields !== undefined || inputBody !== undefined;
      const method = resolveMethod(flags.method, hasBody);

      let data: unknown;
      if (method === "GET") {
        if (inputBody !== undefined) {
          throw new MapiInputError(
            "--input can't be used with GET. Pass -X POST, PUT or PATCH.",
          );
        }

        if (fields) mergeQueryParams(params, fieldsToQuery(fields));
      } else {
        data = inputBody ?? fields;
      }

      this.addPagingParams(params, method);

      this.addScopeParams(params);

      const headers = parseHeaders(flags.header ?? []);

      return { method, subpath, params, data, headers };
    } catch (error) {
      if (error instanceof MapiInputError) this.error(error.message);
      throw error;
    }
  }

  private addPagingParams(params: QueryParams, method: HttpMethod): void {
    const { flags } = this.props;

    if (flags.paginate && method !== "GET") {
      throw new MapiInputError("--paginate only works with GET requests.");
    }

    if (flags.paginate && params.before !== undefined) {
      throw new MapiInputError(
        "--paginate follows page_info.after, so it can't start from a before cursor.",
      );
    }

    if (flags.limit !== undefined && method !== "GET") {
      throw new MapiInputError("--limit only works with GET requests.");
    }

    if (flags.limit !== undefined) {
      if (params.limit !== undefined) {
        throw new MapiInputError(
          "Pass limit once: use --limit, not a limit query param.",
        );
      }

      params.limit = String(flags.limit);
    }
  }

  private addScopeParams(params: QueryParams): void {
    const { environment, branch } = this.props.flags;

    // .knockbranch always stores a branch, so a defaulted branch means the
    // whole scope came from the file.
    const scopeFromFile =
      branch !== undefined &&
      Boolean(this.parseMetadata.flags.branch?.setFromDefault);

    // Either param in the path or -p beats the file. Its branch and environment
    // are a pair, so neither is sent.
    if (
      scopeFromFile &&
      (params.environment !== undefined || params.branch !== undefined)
    ) {
      return;
    }

    this.addScopeParam(params, "environment", environment);
    this.addScopeParam(params, "branch", branch);
    this.scopeFromFile = scopeFromFile;
  }

  private addScopeParam(
    params: QueryParams,
    name: "environment" | "branch",
    value: string | undefined,
  ): void {
    if (value === undefined) return;

    if (params[name] !== undefined) {
      throw new MapiInputError(
        `Pass ${name} once: use --${name}, not a ${name} query param.`,
      );
    }

    params[name] = value;
  }

  private async readInput(source: string): Promise<AnyObj | unknown[]> {
    let text: string;

    if (source === "-") {
      text = await readAllStdin(
        "Nothing on stdin. Pipe the JSON body in, or pass a file path.",
      );
    } else {
      try {
        text = await fs.readFile(source, "utf8");
      } catch {
        throw new MapiInputError(`Could not read --input file "${source}".`);
      }
    }

    const where = source === "-" ? "stdin" : `"${source}"`;
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new MapiInputError(
        `The --input body in ${where} isn't valid JSON. The management API only accepts JSON bodies.`,
      );
    }

    if (typeof body !== "object" || body === null) {
      throw new MapiInputError(
        `The --input body in ${where} must be a JSON object or array.`,
      );
    }

    return body as AnyObj | unknown[];
  }

  /*
   * Loads the API spec, or returns undefined (with a debug note) when it
   * can't be loaded. Only --describe treats a missing spec as an error.
   */
  /*
   * quick is for the spec lookups on ordinary requests: a short timeout, and
   * no fetch for a while after a failed one, so requests aren't held up.
   */
  protected async loadMapiSpec({ quick = false } = {}): Promise<
    { spec: MapiSpec; error?: undefined } | { spec?: undefined; error: Error }
  > {
    try {
      const spec = await loadSpec({
        cacheDir: specCache.dir(this.config),
        apiOrigin: this.sessionContext.apiOrigin,
        refresh: this.props.flags.refresh,
        fetchSpec: () =>
          this.apiV1.getOpenApiSpec(quick ? QUICK_SPEC_TIMEOUT_MS : undefined),
        backoffAfterFailure: quick,
        debug: (msg) => this.debug(msg),
      });
      return { spec };
    } catch (error) {
      this.debug(`Couldn't load the API spec: ${(error as Error).message}`);
      return { error: error as Error };
    }
  }

  private async describe(): Promise<void> {
    const { args, flags } = this.props;

    let subpath: string;
    try {
      ({ subpath } = resolveMapiPath(args.path, this.sessionContext.apiOrigin));
    } catch (error) {
      if (error instanceof MapiInputError) this.error(error.message);
      throw error;
    }

    // Describe the method the request would use: -X, or POST with a body.
    const hasBody =
      (flags.field?.length ?? 0) > 0 ||
      (flags["raw-field"]?.length ?? 0) > 0 ||
      flags.input !== undefined;
    const method =
      flags.method || hasBody
        ? resolveMethod(flags.method, hasBody)
        : undefined;

    const { spec, error } = await this.loadMapiSpec();
    if (!spec) {
      this.error(
        `Couldn't load the management API spec, so there is nothing to describe: ${error.message}`,
      );
    }

    if (spec.stale) {
      this.warn(
        "Couldn't fetch the latest spec, so this comes from an older cached copy.",
      );
    }

    const ops = matchOperations(spec.operations, subpath, method);
    if (ops.length === 0) {
      const what = method ? `${method} ${subpath}` : subpath;
      this.error(
        `The API spec has no operation for ${what}. Run \`knock mapi list\` to see what's available.`,
      );
    }

    if (flags.json) {
      this.log(
        JSON.stringify(
          ops.map((op) => ({
            ...op,
            environment_scoped: isEnvironmentScoped(op),
            confirms: isDestructiveOperation(op),
          })),
        ),
      );
      return;
    }

    this.log(ops.map((op) => formatOperationDetails(op)).join("\n\n"));
  }

  /*
   * Looks the request up in the API spec, when it can be loaded, and applies
   * what the spec says: which operation this is (for the confirmation rule),
   * and whether the endpoint takes a branch.
   */
  private async matchSpec(req: MapiRequest): Promise<void> {
    // GETs never ask for confirmation, so the spec only matters for them
    // when a .knockbranch branch might need dropping.
    if (req.method === "GET" && !this.scopeFromFile) return;

    const { spec } = await this.loadMapiSpec({ quick: true });
    if (!spec) return;

    this.operation = matchOperation(spec.operations, req.method, req.subpath);
    if (!this.operation || req.params.branch === undefined) return;

    const endpoint = `${req.method} ${MAPI_VERSION_PREFIX}${this.operation.path}`;

    switch (branchHandling(this.operation, this.scopeFromFile)) {
      case "drop":
        if (spec.stale) {
          // An old spec may predate branch support here, so don't risk
          // writing to the parent environment.
          this.warn(
            `The cached API spec lists no branch param for ${endpoint}, but it may be out of date. Sending the branch from .knockbranch anyway.`,
          );
          break;
        }

        // The environment is only there as the branch's parent, so it goes too.
        this.logToStderr(
          `‣ Not sending the ${
            req.params.environment === undefined
              ? "branch"
              : "branch and environment"
          } from .knockbranch: ${endpoint} doesn't take a branch.`,
        );
        delete req.params.branch;
        delete req.params.environment;
        break;
      case "warn":
        this.warn(
          `${endpoint} doesn't list a branch param in the API spec. Sending the branch anyway.`,
        );
        break;
      default:
        break;
    }
  }

  needsConfirmation(req: MapiRequest): boolean {
    // Upserts with ?commit=true commit the change straight away.
    const commits = req.method !== "GET" && isTruthyParam(req.params.commit);

    return (
      commits ||
      (this.operation
        ? isDestructiveOperation(this.operation)
        : isDestructiveRequest(req.method, req.subpath))
    );
  }

  private confirmMessage(req: MapiRequest): string {
    const notScoped = this.operation && !isEnvironmentScoped(this.operation);

    const scope = [
      notScoped
        ? undefined
        : `environment: ${req.params.environment ?? "account default"}`,
      req.params.branch ? `branch: ${req.params.branch}` : undefined,
    ]
      .filter(Boolean)
      .join(", ");

    const what = this.operation?.summary ? ` (${this.operation.summary})` : "";
    const scopeText = scope ? ` [${scope}]` : "";
    const notScopedText = notScoped
      ? " This endpoint takes no environment, so it isn't limited to one."
      : "";

    return `${req.method} ${MAPI_VERSION_PREFIX}${req.subpath}${what}${scopeText}.${notScopedText} This can't be undone. Continue?`;
  }

  /*
   * The request as a curl command, with the token left as an env var so it
   * never lands in shell history or a pasted snippet.
   */
  private toCurl(req: MapiRequest): string {
    const parts = ["curl", "-X", req.method, shellQuote(this.fullUrl(req))];
    parts.push("-H", shellQuote("Authorization: Bearer $KNOCK_SERVICE_TOKEN"));

    for (const [name, value] of Object.entries(redactHeaders(req.headers))) {
      parts.push("-H", shellQuote(`${name}: ${value}`));
    }

    if (req.data !== undefined) {
      parts.push(
        "-H",
        shellQuote("Content-Type: application/json"),
        "--data",
        shellQuote(JSON.stringify(req.data)),
      );
    }

    // The token placeholder needs double quotes to expand.
    const command = parts
      .join(" ")
      .replace(
        "'Authorization: Bearer $KNOCK_SERVICE_TOKEN'",
        '"Authorization: Bearer $KNOCK_SERVICE_TOKEN"',
      );

    // A `knock login` session token only works with the CLI's OAuth client,
    // so the command needs a service token instead.
    return this.sessionContext.type === "oauth"
      ? `# Uses a service token from $KNOCK_SERVICE_TOKEN; your knock login session won't work with curl.\n${command}`
      : command;
  }

  private fullUrl(req: MapiRequest): string {
    return (
      mapiBaseUrl(this.sessionContext.apiOrigin) +
      req.subpath +
      buildQueryString(req.params)
    );
  }

  private requestHeaders(req: MapiRequest): Record<string, unknown> {
    return redactHeaders({
      ...(this.apiV1.client.defaults.headers.common as AnyObj),
      ...(this.apiV1.client.defaults.headers as AnyObj),
      ...(req.data === undefined ? {} : { "Content-Type": "application/json" }),
      ...req.headers,
    });
  }

  private printDryRun(req: MapiRequest): void {
    const headers = this.requestHeaders(req);
    const lines = [`${req.method} ${this.fullUrl(req)}`];

    for (const [name, value] of Object.entries(headers)) {
      if (typeof value === "object") continue;
      lines.push(`${name}: ${value}`);
    }

    if (req.data !== undefined) {
      lines.push("", formatBody(req.data, true));
    }

    if (this.props.flags.paginate) {
      const maxPages = this.props.flags["max-pages"] ?? DEFAULT_MAX_PAGES;
      lines.push(
        "",
        `# Would follow page_info.after for up to ${maxPages} pages.`,
      );
    }

    if (this.needsConfirmation(req)) {
      lines.push(
        "",
        this.props.flags.force
          ? "# Would skip the confirmation prompt (--force)."
          : "# Would ask for confirmation before sending.",
      );
    }

    this.log(lines.join("\n"));
  }

  private printRequest(req: MapiRequest): void {
    this.logToStderr(`> ${req.method} ${this.fullUrl(req)}`);
    for (const [name, value] of Object.entries(this.requestHeaders(req))) {
      if (typeof value === "object") continue;
      this.logToStderr(`> ${name}: ${value}`);
    }

    if (req.data !== undefined) {
      this.logToStderr(">");
      this.logToStderr(formatBody(req.data, true));
    }

    this.logToStderr("");
  }

  private printResponseMeta(resp: AxiosResponse): void {
    this.logToStderr(`< HTTP ${resp.status} ${resp.statusText ?? ""}`.trim());
    for (const [name, value] of Object.entries(
      redactHeaders(resp.headers ?? {}),
    )) {
      this.logToStderr(`< ${name}: ${value}`);
    }

    this.logToStderr("");
  }

  private printResponse(resp: AxiosResponse): void {
    const { flags } = this.props;
    if (flags.silent) return;

    const statusLine = `HTTP ${resp.status} ${resp.statusText ?? ""}`.trim();
    const headerLines = Object.entries(redactHeaders(resp.headers ?? {})).map(
      ([name, value]) => `${name}: ${value}`,
    );

    if (flags.include) {
      this.log([statusLine, ...headerLines, ""].join("\n"));
    }

    const pretty = Boolean(process.stdout.isTTY) && !flags.raw && !flags.json;
    const body = formatBody(resp.data, pretty);
    if (body) this.log(body);
  }
}

const formatParams = (op: MapiOperation, location: string): string[] =>
  op.params
    .filter((p) => p.in === location)
    .map((p) => {
      const required = p.required && location !== "path" ? " (required)" : "";
      const desc = p.description ? `  ${p.description.split("\n")[0]}` : "";
      return `  ${p.name}${required}${desc}`;
    });

export const formatOperationDetails = (op: MapiOperation): string => {
  const id = op.operationId ? `  (${op.operationId})` : "";
  const lines = [`${op.method} ${MAPI_VERSION_PREFIX}${op.path}${id}`];

  if (op.summary) lines.push(op.summary);
  if (op.description && op.description.trim() !== op.summary) {
    lines.push("", op.description.trim());
  }

  const pathParams = formatParams(op, "path");
  if (pathParams.length > 0) lines.push("", "Path params:", ...pathParams);

  const queryParams = formatParams(op, "query");
  if (queryParams.length > 0) lines.push("", "Query params:", ...queryParams);

  lines.push(
    "",
    `Body: ${op.hasBody ? "JSON (pass -F/-f fields or --input)" : "none"}`,
    `Environment-scoped: ${
      isEnvironmentScoped(op) ? "yes (--environment)" : "no"
    }`,
    `Asks for confirmation: ${isDestructiveOperation(op) ? "yes" : "no"}`,
  );

  return lines.join("\n");
};
