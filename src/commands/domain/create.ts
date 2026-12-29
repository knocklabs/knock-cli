import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { CustomArgs } from "@/lib/helpers/arg";
import { ApiError } from "@/lib/helpers/error";
import { isSuccessResp } from "@/lib/helpers/request";
import { spinner } from "@/lib/helpers/ux";
import {
  DOMAIN_TYPES,
  DomainData,
  DomainInput,
  DomainType,
  formatDomainErrorMessage,
  LINK_TYPES,
  LinkType,
  renderDomain,
} from "@/lib/marshal/domain";

export default class DomainCreate extends BaseCommand<typeof DomainCreate> {
  static summary = "Create a custom domain.";

  static description =
    "Prints the DNS records to publish with your DNS provider. Once they're published, verify the domain with `knock domain verify`, then choose where it's active with `knock domain update --active-in`.";

  static flags = {
    type: Flags.string({
      summary: "What the domain is used for.",
      options: [...DOMAIN_TYPES],
      required: true,
    }),
    "link-type": Flags.string({
      summary:
        "A kind of tracking the domain serves. Repeatable. Tracking link domains only.",
      options: [...LINK_TYPES],
      multiple: true,
      multipleNonGreedy: true,
    }),
  };

  static args = {
    hostname: CustomArgs.nonEmptyString({
      required: true,
      description: "The domain's hostname, such as links.example.com.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<DomainData | void> {
    const { args, flags } = this.props;
    const type = flags.type as DomainType;
    const linkTypes = flags["link-type"] as LinkType[] | undefined;

    if (linkTypes && type !== "tracking_link") {
      this.error("--link-type only applies to tracking link domains.");
    }

    spinner.start("‣ Creating");

    // The upsert endpoint would update an existing domain, so refuse a hostname that's taken
    // rather than change a domain by mistake.
    const existing = await this.apiV1.getDomain(this.props);
    if (isSuccessResp(existing)) {
      this.error(
        `Domain \`${existing.data.domain}\` already exists. Change it with \`knock domain update\`.`,
      );
    }

    if (existing.status !== 404) {
      this.error(new ApiError(formatDomainErrorMessage(existing, "manage")));
    }

    const input: DomainInput = {
      type,
      ...(linkTypes ? { link_types: [...new Set(linkTypes)] } : {}),
    };

    const resp = await this.apiV1.upsertDomain(args.hostname, input);

    if (!isSuccessResp(resp)) {
      this.error(
        new ApiError(formatDomainErrorMessage(resp, "manage", args.hostname)),
      );
    }

    spinner.stop();

    const { domain } = resp.data;
    if (this.jsonEnabled()) return domain;

    this.log(`‣ Created domain \`${domain.domain}\`\n`);
    renderDomain((message) => this.log(message), domain);
  }
}
