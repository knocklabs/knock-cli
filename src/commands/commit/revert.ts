import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import { indentString } from "@/lib/helpers/string";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class CommitRevert extends BaseCommand<typeof CommitRevert> {
  static summary = "Revert a commit in a given environment.";

  static description = `
Reverts a commit by committing the resource's version from before it. The
revert is a new commit, so it can be promoted like any other commit.

Any uncommitted changes to the resource are discarded. Most resources can only
be reverted in the development environment or a branch.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment the commit is in.",
    }),
    branch: CustomFlags.branch,
    force: Flags.boolean({
      summary: "Skip the confirmation prompt.",
    }),
  };

  static args = {
    id: Args.string({
      required: true,
      description: "The ID of the commit to revert.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.RevertCommitResp | void> {
    const { args, flags } = this.props;
    const { id } = args;
    const scope = formatCommandScope(flags);

    if (flags.json && !flags.force) {
      this.error("Pass --force to revert a commit when using --json.");
    }

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Revert commit \`${id}\` in ${scope}? This commits the resource's version from before the commit and discards any uncommitted changes to it. Most resources can only be reverted in the development environment or a branch.`,
        { requireInteractive: true },
      );
      if (!confirmed) {
        this.error("Revert cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.RevertCommitResp>(
      () => this.apiV1.revertCommit(this.props),
      { action: `‣ Reverting commit \`${id}\`` },
    );

    if (flags.json) return resp.data;

    const { commit } = resp.data;

    this.log(`‣ Successfully reverted commit \`${id}\` in ${scope}.`);
    if (commit) {
      this.log(indentString(`New commit id: ${commit.id}`, 4));
    }
  }
}
