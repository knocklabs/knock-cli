import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { CustomArgs } from "@/lib/helpers/arg";
import { formatCommandScope } from "@/lib/helpers/command";
import { KnockEnv } from "@/lib/helpers/const";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinnerV2 } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class BranchMerge extends BaseCommand<typeof BranchMerge> {
  static summary =
    "Merges a branch into the specified environment (defaults to development).";

  static args = {
    slug: CustomArgs.slug({
      required: true,
      description: "The slug of the branch to merge",
    }),
  };

  static flags = {
    environment: {
      ...CustomFlags.environment,
      summary: "The environment the branch merges into.",
      default: KnockEnv.Development,
    },
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
    delete: Flags.boolean({
      summary: "Delete the branch after merging.",
      default: true,
      allowNo: true,
    }),
  };

  async run(): Promise<void> {
    const { args, flags } = this.props;

    const promotePrompt = `Merge all changes from branch \`${args.slug}\` into the ${this.formattedEnvironment}?`;
    const shouldPromote = flags.force || (await promptToConfirm(promotePrompt));
    if (!shouldPromote) return;

    await this.promoteBranchCommits();

    if (!flags.delete) return;

    const deletePrompt = `Delete branch \`${args.slug}\`?`;
    const shouldDelete = flags.force || (await promptToConfirm(deletePrompt));
    if (!shouldDelete) return;

    await this.deleteBranch();
  }

  private async promoteBranchCommits(): Promise<void> {
    const { args, flags } = this.props;

    await withSpinnerV2(() =>
      this.apiV1.mgmtClient.commits.promoteAll({
        branch: args.slug,
        to_environment: flags.environment!,
      }),
    );

    this.log(
      `‣ Successfully merged all changes into the ${this.formattedEnvironment}`,
    );
  }

  private async deleteBranch(): Promise<void> {
    const { args, flags } = this.props;

    await withSpinnerV2(
      () =>
        this.apiV1.mgmtClient.branches.delete(args.slug, {
          environment: flags.environment,
        }),
      { action: "‣ Deleting branch" },
    );

    this.log(`‣ Successfully deleted branch \`${args.slug}\``);
  }

  private get formattedEnvironment(): string {
    const { flags } = this.props;
    return formatCommandScope({ environment: flags.environment });
  }
}
