import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import {
  findLocalResourceDir,
  removeLocalResourceDir,
} from "@/lib/helpers/local-resource-dir";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";
import { WORKFLOW_JSON } from "@/lib/marshal/workflow";

type ArchiveWorkflowResult = ApiV1.ArchiveWorkflowResp & {
  local_dir_removed?: string;
};

export default class WorkflowArchive extends BaseCommand<
  typeof WorkflowArchive
> {
  static summary = "Archive a workflow (affects ALL environments).";

  static description = `
WARNING: Archiving a workflow affects ALL environments, not only the one you
pass. The workflow is archived in every environment and its key is freed, so a
new workflow can use it. Restore it with \`knock workflow unarchive\`.

Archiving can't target a branch. Run \`knock branch exit\` first if you are on
one.

If a local copy exists in <knock dir>/workflows/<key> (or in --workflows-dir),
that directory is removed so a later push does not create the workflow again.
Any changes in it that you haven't pushed are lost.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
    branch: CustomFlags.branch,
    "workflows-dir": CustomFlags.dirPath({
      summary:
        "The directory to look in for a local copy of the workflow. Defaults to the workflows directory in your knock dir.",
    }),
    force: Flags.boolean({
      summary:
        "Skip the confirmation prompt. A local copy of the workflow, if found, is still removed.",
    }),
  };

  static args = {
    workflowKey: Args.string({
      required: true,
      description: "The key of the workflow to archive.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ArchiveWorkflowResult | void> {
    const { args, flags } = this.props;
    const { workflowKey } = args;
    const { branch, force, json } = flags;

    if (branch) {
      this.error(
        `Archiving a workflow affects every environment, so it can't run from the \`${branch}\` branch. ` +
          "Run `knock branch exit` and try again.",
      );
    }

    if (json && !force) {
      this.error("Pass --force to archive a workflow when using --json.");
    }

    const localDir = await findLocalResourceDir({
      projectConfig: this.projectConfig,
      resourceType: "workflow",
      key: workflowKey,
      jsonFile: WORKFLOW_JSON,
      resourcesDir: flags["workflows-dir"],
    });

    if (!force) {
      const localNote = localDir
        ? `\nThe local directory at ${localDir} will also be removed so a later push does not create it again. Any changes in it that you haven't pushed will be lost.`
        : "";
      const confirmed = await promptToConfirm(
        `WARNING: Archiving workflow \`${workflowKey}\` will affect ALL environments.${localNote} Continue?`,
        { requireInteractive: true },
      );
      if (!confirmed) {
        this.error("Archive cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.ArchiveWorkflowResp>(
      () => this.apiV1.archiveWorkflow(this.props),
      { action: `‣ Archiving workflow \`${workflowKey}\`` },
    );

    const removal = await removeLocalResourceDir(localDir);
    if (!removal.removed && removal.error) {
      this.warn(
        `Could not remove local directory at ${localDir}. A later push will create this workflow again. ${removal.error.message}`,
      );
    }

    if (json) {
      return removal.removed
        ? { ...resp.data, local_dir_removed: localDir }
        : resp.data;
    }

    this.log(
      `‣ Successfully archived workflow \`${workflowKey}\` across all environments. ` +
        `Run \`knock workflow unarchive ${workflowKey} ${formatScopeFlags(
          flags,
        )}\` to restore it.`,
    );

    if (removal.removed) {
      this.log(
        `‣ Removed local directory at ${localDir} so a later push does not create it again.`,
      );
    }
  }
}
