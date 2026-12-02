import { Args, Flags } from "@oclif/core";
import { AxiosResponse } from "axios";

import BaseCommand from "@/lib/base-command";
import * as CustomFlags from "@/lib/helpers/flag";
import {
  addQueryParam,
  formatBody,
  HTTP_METHODS,
  HttpMethod,
  MAPI_VERSION_PREFIX,
  MapiInputError,
  QueryParams,
  resolveMapiPath,
  resolveMethod,
  splitKeyValue,
} from "@/lib/helpers/mapi";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";

export type MapiRequest = {
  method: HttpMethod;
  subpath: string;
  params: QueryParams;
};

export default class Mapi extends BaseCommand<typeof Mapi> {
  static summary = "Send a request to any Knock management API endpoint.";

  static description = `
Sends an authenticated request to the management API and prints the JSON
response. It uses the same login, service token, environment and branch as
every other command, so it reaches endpoints that don't have a dedicated
command yet.

<path> is relative to /v1, for example /tags or /sources/stripe/logs. A
leading /v1 is accepted. The path can't leave /v1.

The method defaults to GET. Pass query params with --param (-p), or in the
path itself.

The response body goes to stdout, pretty-printed in a terminal. The command
exits 1 for any non-2xx response. DELETE requests ask for confirmation
first. Pass --force to skip it, for example in CI.
`.trim();

  static examples = [
    "<%= config.bin %> <%= command.id %> /tags",
    "<%= config.bin %> <%= command.id %> /sources/stripe/logs --environment production -p event=invoice.paid",
    "<%= config.bin %> <%= command.id %> /preference_categories/product-updates -X PUT",
    "<%= config.bin %> <%= command.id %> /webhooks/wh_123 -X DELETE --environment development --force",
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
      summary: "The HTTP method. Defaults to GET.",
      options: [...HTTP_METHODS, ...HTTP_METHODS.map((m) => m.toLowerCase())],
    }),
    param: Flags.string({
      char: "p",
      summary: "A query param as key=value. Repeat for more.",
      multiple: true,
    }),
    environment: Flags.string({
      summary:
        "Sent as the environment query param. When omitted, the account's default environment is used.",
    }),
    branch: CustomFlags.branch,
    force: Flags.boolean({
      summary: "Skip the confirmation prompt for destructive requests.",
    }),
  };

  async run(): Promise<void> {
    const req = await this.buildRequest();

    if (this.needsConfirmation(req) && !this.props.flags.force) {
      const confirmed = await promptToConfirm(this.confirmMessage(req), {
        requireInteractive: true,
      });
      if (!confirmed) this.error("Request cancelled.");
    }

    const showSpinner = Boolean(process.stderr.isTTY);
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

    this.printResponse(resp);

    const ok = resp.status >= 200 && resp.status < 300;
    if (!ok) {
      this.logToStderr(`${req.method} ${req.subpath} → ${resp.status}`);
      this.exit(1);
    }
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

      const method = resolveMethod(flags.method, false);

      this.addScopeParam(params, "environment", flags.environment, false);
      this.addScopeParam(
        params,
        "branch",
        flags.branch,
        Boolean(this.parseMetadata.flags.branch?.setFromDefault),
      );

      return { method, subpath, params };
    } catch (error) {
      if (error instanceof MapiInputError) this.error(error.message);
      throw error;
    }
  }

  private addScopeParam(
    params: QueryParams,
    name: "environment" | "branch",
    value: string | undefined,
    fromDefault: boolean,
  ): void {
    if (value === undefined) return;

    if (params[name] !== undefined) {
      // A branch typed in the path or with -p beats the .knockbranch file.
      if (fromDefault) return;

      throw new MapiInputError(
        `Pass ${name} once: use --${name}, not a ${name} query param.`,
      );
    }

    params[name] = value;
  }

  needsConfirmation(req: MapiRequest): boolean {
    return req.method === "DELETE";
  }

  private confirmMessage(req: MapiRequest): string {
    const scope = [
      `environment: ${req.params.environment ?? "account default"}`,
      req.params.branch ? `branch: ${req.params.branch}` : undefined,
    ]
      .filter(Boolean)
      .join(", ");

    return `${req.method} ${MAPI_VERSION_PREFIX}${req.subpath} (${scope}). This can't be undone. Continue?`;
  }

  private printResponse(resp: AxiosResponse): void {
    const pretty = Boolean(process.stdout.isTTY);
    const body = formatBody(resp.data, pretty);
    if (body) this.log(body);
  }
}
