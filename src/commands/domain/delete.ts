import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { CustomArgs } from "@/lib/helpers/arg";
import { ApiError } from "@/lib/helpers/error";
import { isSuccessResp } from "@/lib/helpers/request";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import { formatDomainErrorMessage } from "@/lib/marshal/domain";

type DeleteResult = {
  domain: string;
  deleted: true;
};

export default class DomainDelete extends BaseCommand<typeof DomainDelete> {
  static summary = "Permanently delete a custom domain.";

  static description =
    "Messages stop using the domain. A preference center domain that's still active in an environment can't be deleted; clear its environments first with `knock domain update --active-in none`.";

  static flags = {
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  static args = {
    hostname: CustomArgs.nonEmptyString({
      required: true,
      description: "The domain's hostname, such as links.example.com.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<DeleteResult | void> {
    const { args, flags } = this.props;

    if (this.jsonEnabled() && !flags.force) {
      this.error("Pass --force to delete a domain with JSON output.");
    }

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Delete domain \`${args.hostname}\`? This can't be undone.`,
        { requireInteractive: true },
      );
      if (!confirmed) this.error("Delete cancelled.");
    }

    spinner.start("‣ Deleting domain");
    const resp = await this.apiV1.deleteDomain(args.hostname);

    if (!isSuccessResp(resp)) {
      this.error(
        new ApiError(formatDomainErrorMessage(resp, "manage", args.hostname)),
      );
    }

    spinner.stop();

    if (this.jsonEnabled()) return { domain: args.hostname, deleted: true };

    this.log(`‣ Deleted domain \`${args.hostname}\``);
  }
}
