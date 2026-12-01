import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import * as CustomFlags from "@/lib/helpers/flag";
import {
  findLocalResourceDir,
  removeLocalResourceDir,
} from "@/lib/helpers/local-resource-dir";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";
import { REUSABLE_REQUEST_JSON } from "@/lib/marshal/reusable-request";

export default class ReusableRequestArchive extends BaseCommand<
  typeof ReusableRequestArchive
> {
  static summary = "Archive a reusable request (affects ALL environments).";

  static description = `
WARNING: Archiving a reusable request affects ALL environments. Restore it with
\`knock reusable-request unarchive\`.

Archiving can't target a branch. Run \`knock branch exit\` first if you are on
one.

If a local copy exists in <knock dir>/reusable-requests/<key> (or in
--reusable-requests-dir), that directory is removed so a later push does not
create the reusable request again. Any changes in it that you haven't pushed
are lost.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
    branch: CustomFlags.branch,
    "reusable-requests-dir": CustomFlags.dirPath({
      summary:
        "The directory to look in for a local copy of the reusable request. Defaults to the reusable-requests directory in your knock dir.",
    }),
    force: Flags.boolean({
      summary:
        "Skip the confirmation prompt. A local copy of the reusable request, if found, is still removed.",
    }),
  };

  static args = {
    reusableRequestKey: Args.string({
      required: true,
      description: "The key of the reusable request to archive.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.ArchiveReusableRequestResp | void> {
    const { reusableRequestKey } = this.props.args;
    const { branch, force, json } = this.props.flags;

    // The API archives every copy of the key and refuses a branch, so don't
    // let a branch (including one from the branch file) look like it scopes
    // the archive.
    if (branch) {
      this.error(
        `Archiving a reusable request affects every environment, so it can't run from the \`${branch}\` branch. ` +
          "Run `knock branch exit` and try again.",
      );
    }

    if (json && !force) {
      this.error(
        "Pass --force to archive a reusable request when using --json.",
      );
    }

    const localDir = await findLocalResourceDir({
      projectConfig: this.projectConfig,
      resourceType: "reusable_request",
      key: reusableRequestKey,
      jsonFile: REUSABLE_REQUEST_JSON,
      resourcesDir: this.props.flags["reusable-requests-dir"],
    });

    if (!force) {
      const localNote = localDir
        ? `\nThe local directory at ${localDir} will also be removed so a later push does not create it again. Any changes in it that you haven't pushed will be lost.`
        : "";
      const confirmed = await promptToConfirm(
        `WARNING: Archiving reusable request \`${reusableRequestKey}\` will affect ALL environments.${localNote} Continue?`,
        { requireInteractive: true },
      );
      if (!confirmed) {
        this.error("Archive cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.ArchiveReusableRequestResp>(
      () => this.apiV1.archiveReusableRequest(this.props),
      { action: `‣ Archiving reusable request \`${reusableRequestKey}\`` },
    );

    const removal = await removeLocalResourceDir(localDir);
    if (!removal.removed && removal.error) {
      this.warn(
        `Could not remove local directory at ${localDir}. A later push will create this reusable request again. ${removal.error.message}`,
      );
    }

    const removedLocalDir = removal.removed;

    if (json) {
      if (removedLocalDir && localDir) {
        this.warn(
          `Removed local directory at ${localDir} so a later push does not create it again.`,
        );
      }

      return resp.data;
    }

    this.log(
      `‣ Successfully archived reusable request \`${reusableRequestKey}\` across all environments.`,
    );

    if (removedLocalDir && localDir) {
      this.log(
        `‣ Removed local directory at ${localDir} so a later push does not create it again.`,
      );
    }
  }
}
