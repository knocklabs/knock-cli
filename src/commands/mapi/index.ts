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
  MapiInputError,
  mergeQueryParams,
  orderFieldInputs,
  parseHeaders,
  QueryParams,
  redactHeaders,
  resolveMapiPath,
  resolveMethod,
  splitKeyValue,
} from "@/lib/helpers/mapi";
import { AnyObj } from "@/lib/helpers/object.isomorphic";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import {
  branchHandling,
  fetchSpecFromApi,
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

Deletes, archives and one-way actions (commit, promote, revert, send, run,
cancel, discard, reset) ask for confirmation first. Pass --force to skip it,
for example in CI.

Run \`knock mapi list\` to see every endpoint, and add --describe to a request
to see its params without sending it. A branch from .knockbranch isn't sent
to endpoints that don't take one.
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
    }),
    branch: CustomFlags.branch,
    include: Flags.boolean({
      char: "i",
      summary: "Print the response status and headers before the body.",
    }),
    raw: Flags.boolean({
      summary: "Print compact JSON, even in a terminal.",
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
      exclusive: ["dry-run"],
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
    const { flags } = this.props;
    if (flags.verbose) this.printRequest(req);

    const showSpinner = !flags.silent && Boolean(process.stderr.isTTY);
    if (showSpinner) spinner.start(`‣ ${req.method} ${req.subpath}`);

    let resp: AxiosResponse;
    try {
      resp = await this.apiV1.mapiRequest(req);
    } catch (error) {
      if (showSpinner) spinner.stop("failed");
      const message = error instanceof Error ? error.message : String(error);
      this.error(`Request failed: ${message}`);
    }

    if (showSpinner) spinner.stop();
    if (flags.verbose) this.printResponseMeta(resp);

    return resp;
  }

  /*
   * Follows page_info.after until it runs out, or until --max-pages, and
   * returns one response whose body holds every entry. The page_info is the
   * last page's, so a stopped run shows the cursor to carry on from.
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

    while (pageInfo.after && pages < maxPages) {
      const params: QueryParams = { ...req.params, after: pageInfo.after };
      delete params.before;

      // Pages depend on the cursor from the one before.
      // eslint-disable-next-line no-await-in-loop
      const resp = await this.send({ ...req, params });
      if (!isOk(resp)) return resp;

      if (!isPaginated(resp.data)) {
        this.error(
          `Page ${pages + 1} of ${
            req.subpath
          } had no entries and page_info, so pagination stopped.`,
        );
      }

      entries.push(...resp.data.entries);
      pageInfo = resp.data.page_info;
      last = resp;
      pages++;
    }

    if (pageInfo.after && !flags.silent) {
      this.logToStderr(
        `‣ Stopped after ${pages} pages (--max-pages). Pass -p after=${pageInfo.after} to carry on.`,
      );
    }

    return { ...last, data: { entries, page_info: pageInfo } };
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

      if (flags.paginate && method !== "GET") {
        throw new MapiInputError("--paginate only works with GET requests.");
      }

      if (flags.limit !== undefined) {
        if (params.limit !== undefined) {
          throw new MapiInputError(
            "Pass limit once: use --limit, not a limit query param.",
          );
        }

        params.limit = String(flags.limit);
      }

      this.addScopeParam(params, "environment", flags.environment);
      this.addScopeParam(params, "branch", flags.branch);

      const headers = parseHeaders(flags.header ?? []);

      return { method, subpath, params, data, headers };
    } catch (error) {
      if (error instanceof MapiInputError) this.error(error.message);
      throw error;
    }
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

  private async readInput(source: string): Promise<unknown> {
    let text: string;

    if (source === "-") {
      if (process.stdin.isTTY) {
        throw new MapiInputError(
          "Nothing on stdin. Pipe the JSON body in, or pass a file path.",
        );
      }

      const chunks: Buffer[] = [];
      for await (const chunk of process.stdin) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }

      text = Buffer.concat(chunks).toString("utf8");
    } else {
      try {
        text = await fs.readFile(source, "utf8");
      } catch {
        throw new MapiInputError(`Could not read --input file "${source}".`);
      }
    }

    try {
      return JSON.parse(text) as AnyObj;
    } catch {
      const where = source === "-" ? "stdin" : `"${source}"`;
      throw new MapiInputError(
        `The --input body in ${where} isn't valid JSON. The management API only accepts JSON bodies.`,
      );
    }
  }

  /*
   * Loads the API spec, or returns undefined (with a debug note) when it
   * can't be loaded. Only --describe treats a missing spec as an error.
   */
  protected async loadMapiSpec(): Promise<MapiSpec | undefined> {
    try {
      return await loadSpec({
        cacheDir: specCache.dir(this.config),
        apiOrigin: this.sessionContext.apiOrigin,
        refresh: this.props.flags.refresh,
        fetchSpec: (origin) => fetchSpecFromApi(origin, this.config.userAgent),
        debug: (msg) => this.debug(msg),
      });
    } catch (error) {
      this.debug(`Couldn't load the API spec: ${(error as Error).message}`);
      return undefined;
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

    const method = flags.method
      ? resolveMethod(flags.method, false)
      : undefined;

    const spec = await this.loadMapiSpec();
    if (!spec) {
      this.error(
        "Couldn't load the management API spec, so there is nothing to describe. Run with DEBUG=* for details.",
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

    this.log(ops.map((op) => formatOperationDetails(op)).join("\n\n"));
  }

  /*
   * Looks the request up in the API spec, when it can be loaded, and applies
   * what the spec says: which operation this is (for the confirmation rule),
   * and whether the endpoint takes a branch.
   */
  private async matchSpec(req: MapiRequest): Promise<void> {
    const spec = await this.loadMapiSpec();
    if (!spec) return;

    this.operation = matchOperation(spec.operations, req.method, req.subpath);
    if (!this.operation || req.params.branch === undefined) return;

    const endpoint = `${req.method} ${MAPI_VERSION_PREFIX}${this.operation.path}`;
    const fromFile = Boolean(this.parseMetadata.flags.branch?.setFromDefault);

    switch (branchHandling(this.operation, fromFile)) {
      case "drop":
        delete req.params.branch;
        this.logToStderr(
          `‣ Not sending the branch from .knockbranch: ${endpoint} doesn't take a branch.`,
        );
        break;
      case "warn":
        this.warn(
          `${endpoint} doesn't list a branch param in the API spec. Sending --branch anyway.`,
        );
        break;
      default:
        break;
    }
  }

  needsConfirmation(req: MapiRequest): boolean {
    return this.operation
      ? isDestructiveOperation(this.operation)
      : isDestructiveRequest(req.method, req.subpath);
  }

  private confirmMessage(req: MapiRequest): string {
    const scope = [
      `environment: ${req.params.environment ?? "account default"}`,
      req.params.branch ? `branch: ${req.params.branch}` : undefined,
    ]
      .filter(Boolean)
      .join(", ");

    const what = this.operation?.summary ? ` (${this.operation.summary})` : "";
    const notScoped =
      this.operation && !isEnvironmentScoped(this.operation)
        ? " This endpoint takes no environment, so it isn't limited to one."
        : "";

    return `${req.method} ${MAPI_VERSION_PREFIX}${req.subpath}${what} [${scope}].${notScoped} This can't be undone. Continue?`;
  }

  /*
   * The request as a curl command, with the token left as an env var so it
   * never lands in shell history or a pasted snippet.
   */
  private toCurl(req: MapiRequest): string {
    const parts = ["curl", "-X", req.method, shellQuote(this.fullUrl(req))];
    parts.push("-H", shellQuote("Authorization: Bearer $KNOCK_SERVICE_TOKEN"));

    for (const [name, value] of Object.entries(req.headers)) {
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
    return parts
      .join(" ")
      .replace(
        "'Authorization: Bearer $KNOCK_SERVICE_TOKEN'",
        '"Authorization: Bearer $KNOCK_SERVICE_TOKEN"',
      );
  }

  private fullUrl(req: MapiRequest): string {
    const origin = new URL(this.sessionContext.apiOrigin).origin;
    return (
      origin + MAPI_VERSION_PREFIX + req.subpath + buildQueryString(req.params)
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

    const pretty = Boolean(process.stdout.isTTY) && !flags.raw;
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
