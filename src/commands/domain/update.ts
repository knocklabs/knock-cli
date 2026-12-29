import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { CustomArgs } from "@/lib/helpers/arg";
import { ApiError } from "@/lib/helpers/error";
import { isSuccessResp } from "@/lib/helpers/request";
import { spinner } from "@/lib/helpers/ux";
import {
  DomainData,
  DomainInput,
  formatDomainErrorMessage,
  LINK_TYPES,
  NONE,
  parseActiveIn,
  parseLinkTypes,
  renderDomain,
} from "@/lib/marshal/domain";

export default class DomainUpdate extends BaseCommand<typeof DomainUpdate> {
  static summary = "Change where a custom domain is active, or what it serves.";

  static description =
    "Only a verified domain can change. --active-in replaces the domain's environments in your current project; environments in other projects are left alone. An environment has one preference center domain, so making one active there takes the previous one out of it.";

  static flags = {
    "active-in": Flags.string({
      summary:
        "An environment slug to make the domain active in. Repeatable. Replaces the current ones; `none` clears them.",
      multiple: true,
      multipleNonGreedy: true,
    }),
    "link-type": Flags.string({
      summary:
        "A kind of tracking the domain serves, in every project that uses it. Repeatable. Replaces the current ones; `none` clears them. Tracking link domains only.",
      options: [...LINK_TYPES, NONE],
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

    const activeIn = parseActiveIn(flags["active-in"]);
    if (activeIn.error) this.error(activeIn.error);

    const { linkTypes, error } = parseLinkTypes(flags["link-type"]);
    if (error) this.error(error);

    if (!activeIn.environments && !linkTypes) {
      this.error("Nothing to change. Pass --active-in or --link-type.");
    }

    spinner.start("‣ Updating");

    // The upsert endpoint would create a domain it can't find, so check first that a typo doesn't
    // make a new one.
    const existing = await this.apiV1.getDomain(this.props);
    if (existing.status === 404) {
      this.error(
        `No domain \`${args.hostname}\`. Create it with \`knock domain create\`.`,
      );
    }

    if (!isSuccessResp(existing)) {
      this.error(new ApiError(formatDomainErrorMessage(existing, "manage")));
    }

    if (linkTypes && existing.data.type !== "tracking_link") {
      this.error("--link-type only applies to tracking link domains.");
    }

    const input: DomainInput = {
      ...(activeIn.environments ? { environments: activeIn.environments } : {}),
      ...(linkTypes ? { link_types: linkTypes } : {}),
    };

    // Send the hostname as Knock stores it, so a different case updates the same domain.
    const hostname = existing.data.domain;
    const resp = await this.apiV1.upsertDomain(hostname, input);

    if (!isSuccessResp(resp)) {
      this.error(
        new ApiError(formatDomainErrorMessage(resp, "manage", hostname)),
      );
    }

    spinner.stop();

    const { domain } = resp.data;
    if (this.jsonEnabled()) return domain;

    this.log(`‣ Updated domain \`${domain.domain}\`\n`);
    renderDomain((message) => this.log(message), domain);
  }
}
