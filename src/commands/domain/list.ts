import { Flags } from "@oclif/core";
import { AxiosResponse } from "axios";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatDate } from "@/lib/helpers/date";
import { merge } from "@/lib/helpers/object.isomorphic";
import {
  maybePromptPageAction,
  pageFlags,
  paramsForPageAction,
} from "@/lib/helpers/page";
import { table } from "@/lib/helpers/table";
import {
  DOMAIN_TYPES,
  formatActiveIn,
  withDomainSpinner,
} from "@/lib/marshal/domain";

export default class DomainList extends BaseCommand<typeof DomainList> {
  static summary = "Display all custom domains for the account.";

  static description =
    "Domains belong to the account. Each one's active-in environments are the ones in your current project.";

  static flags = {
    type: Flags.string({
      summary: "Filter domains by type.",
      options: [...DOMAIN_TYPES],
    }),
    ...pageFlags,
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.ListDomainResp | void> {
    const resp = await this.request();

    if (this.jsonEnabled()) return resp.data;

    return this.render(resp.data);
  }

  async request(pageParams = {}): Promise<AxiosResponse<ApiV1.ListDomainResp>> {
    const props = merge(this.props, { flags: { ...pageParams } });

    return withDomainSpinner<ApiV1.ListDomainResp>(
      () => this.apiV1.listDomains(props),
      "read",
    );
  }

  async render(data: ApiV1.ListDomainResp): Promise<void> {
    const { entries } = data;

    const noun = entries.length === 1 ? "domain" : "domains";
    this.log(`‣ Showing ${entries.length} ${noun}\n`);

    // Never cut off a hostname: other domain commands take the whole of it.
    table(
      entries,
      {
        domain: {
          header: "Domain",
        },
        type: {
          header: "Type",
        },
        status: {
          header: "Status",
        },
        environments: {
          header: "Active in",
          get: (entry) => formatActiveIn(entry),
        },
        updated_at: {
          header: "Updated at",
          get: (entry) => formatDate(entry.updated_at),
        },
      },
      { "no-truncate": true },
    );

    return this.prompt(data);
  }

  async prompt(data: ApiV1.ListDomainResp): Promise<void> {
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
