import { Flags } from "@oclif/core";
import { AxiosResponse } from "axios";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { formatDate } from "@/lib/helpers/date";
import * as CustomFlags from "@/lib/helpers/flag";
import { merge } from "@/lib/helpers/object.isomorphic";
import {
  maybePromptPageAction,
  pageFlags,
  paramsForPageAction,
} from "@/lib/helpers/page";
import { withSpinner } from "@/lib/helpers/request";
import { table } from "@/lib/helpers/table";
import { API_KEY_TYPES } from "@/lib/marshal/api-key";

export default class ApiKeyList extends BaseCommand<typeof ApiKeyList> {
  static summary = "Display all API keys for an environment.";

  static description =
    "Only an obfuscated form of each key is shown. Branches use the API keys of the environment they're based on.";

  static flags = {
    environment: CustomFlags.environment,
    type: Flags.string({
      summary: "Filter API keys by type.",
      options: [...API_KEY_TYPES],
    }),
    ...pageFlags,
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.ListApiKeyResp | void> {
    const resp = await this.request();

    if (this.jsonEnabled()) return resp.data;

    return this.render(resp.data);
  }

  async request(pageParams = {}): Promise<AxiosResponse<ApiV1.ListApiKeyResp>> {
    const props = merge(this.props, { flags: { ...pageParams } });

    return withSpinner<ApiV1.ListApiKeyResp>(() =>
      this.apiV1.listApiKeys(props),
    );
  }

  async render(data: ApiV1.ListApiKeyResp): Promise<void> {
    const { entries } = data;

    const scope = formatCommandScope(this.props.flags);
    const noun = entries.length === 1 ? "API key" : "API keys";
    this.log(`‣ Showing ${entries.length} ${noun} in ${scope}\n`);

    // Never cut off a column. Revoking a key needs its whole ID, and telling keys apart needs the
    // end of the obfuscated key.
    table(
      entries,
      {
        id: {
          header: "ID",
        },
        name: {
          header: "Name",
        },
        type: {
          header: "Type",
        },
        scope: {
          header: "Scope",
        },
        obfuscated_key: {
          header: "Key",
        },
        created_at: {
          header: "Created at",
          get: (entry) => formatDate(entry.created_at),
        },
      },
      { "no-truncate": true },
    );

    return this.prompt(data);
  }

  async prompt(data: ApiV1.ListApiKeyResp): Promise<void> {
    const { page_info } = data;

    const pageAction = await maybePromptPageAction(page_info);
    const pageParams = pageAction && paramsForPageAction(pageAction, page_info);

    if (pageParams) {
      this.log("\n");

      const resp = await this.request(pageParams);
      return this.render(resp.data);
    }
  }
}
