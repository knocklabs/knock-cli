import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { CustomArgs } from "@/lib/helpers/arg";
import * as CustomFlags from "@/lib/helpers/flag";
import { prune } from "@/lib/helpers/object.isomorphic";
import { withSpinnerV2 } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class BranchDelete extends BaseCommand<typeof BranchDelete> {
  static summary = "Deletes an existing branch with the given slug.";

  static args = {
    slug: CustomArgs.slug({
      required: true,
      description: "The slug of the branch to delete",
    }),
  };

  static flags = {
    environment: { ...CustomFlags.environment, default: undefined },
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  async run(): Promise<void> {
    const { args, flags } = this.props;

    // Confirm before deleting the branch, unless forced
    const prompt = `Delete branch \`${args.slug}\`?`;
    const input = flags.force || (await promptToConfirm(prompt));
    if (!input) return;

    await withSpinnerV2(
      () =>
        this.apiV1.mgmtClient.branches.delete(
          args.slug,
          prune({ environment: flags.environment }),
        ),
      { action: "‣ Deleting branch" },
    );

    this.log(`‣ Successfully deleted branch \`${args.slug}\``);
  }
}
