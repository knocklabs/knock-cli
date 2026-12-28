import { Args, Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { ApiError } from "@/lib/helpers/error";
import { isSuccessResp } from "@/lib/helpers/request";
import { spinner } from "@/lib/helpers/ux";
import {
  DomainData,
  DomainInput,
  formatDomainErrorMessage,
  LINK_TYPES,
  LinkType,
  parseActiveIn,
  renderDomain,
} from "@/lib/marshal/domain";

export default class DomainUpdate extends BaseCommand<typeof DomainUpdate> {
  static summary = "Change where a custom domain is active, or what it serves.";

  static description =
    "Only a verified domain can change. --active-in replaces the domain's environments in your current project; environments in other projects are left alone.";

  static flags = {
    "active-in": Flags.string({
      summary:
        "An environment slug to make the domain active in. Repeatable. Replaces the current ones; `none` clears them.",
      multiple: true,
    }),
    "link-type": Flags.string({
      summary:
        "A kind of tracking the domain serves. Repeatable. Replaces the current ones. Tracking link domains only.",
      options: [...LINK_TYPES],
      multiple: true,
    }),
  };

  static args = {
    hostname: Args.string({
      required: true,
      description: "The domain's hostname, such as links.example.com.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<DomainData | void> {
    const { args, flags } = this.props;
    const linkTypes = flags["link-type"] as LinkType[] | undefined;

    const activeIn = parseActiveIn(flags["active-in"]);
    if (activeIn.error) this.error(activeIn.error);

    if (!activeIn.environments && !linkTypes) {
      this.error("Nothing to change. Pass --active-in or --link-type.");
    }

    spinner.start("‣ Updating");

    // The upsert endpoint would create a domain it can't find, so check first that a typo doesn't
    // make a new one.
    const existing = await this.apiV1.getDomain(this.props);
    if (existing.status === 404) {
      spinner.stop();
      this.error(
        `No domain \`${args.hostname}\`. Create it with \`knock domain create\`.`,
      );
    }

    if (!isSuccessResp(existing)) {
      spinner.stop();
      this.error(new ApiError(formatDomainErrorMessage(existing, "manage")));
    }

    if (linkTypes && existing.data.type !== "tracking_link") {
      spinner.stop();
      this.error("--link-type only applies to tracking link domains.");
    }

    const input: DomainInput = {
      ...(activeIn.environments ? { environments: activeIn.environments } : {}),
      ...(linkTypes ? { link_types: [...new Set(linkTypes)] } : {}),
    };

    // Send the hostname as Knock stores it, so a different case updates the same domain.
    const hostname = existing.data.domain;
    const resp = await this.apiV1.upsertDomain(hostname, input);
    spinner.stop();

    if (!isSuccessResp(resp)) {
      this.error(
        new ApiError(formatDomainErrorMessage(resp, "manage", hostname)),
      );
    }

    const { domain } = resp.data;
    if (this.jsonEnabled()) return domain;

    this.log(`‣ Updated domain \`${domain.domain}\`\n`);
    renderDomain((message) => this.log(message), domain);
  }
}
