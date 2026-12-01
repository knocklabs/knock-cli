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
import { RESOURCE_SUBDIRS } from "@/lib/resources";

export default class ReusableRequestArchive extends BaseCommand<
  typeof ReusableRequestArchive
> {
  static summary = "Archive a reusable request (affects ALL environments).";

  static description = `
WARNING: Archiving a reusable request affects ALL environments. Restore it with
\`knock reusable-request unarchive\`.

If a local copy exists at <knock dir>/reusable-requests/<key>, that directory
is removed so a later push does not create the reusable request again.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
    branch: CustomFlags.branch,
    force: Flags.boolean({
      summary: "Skip confirmation prompt.",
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
    const { force, json } = this.props.flags;

    if (json && !force) {
      this.error(
        "Pass --force to archive a reusable request when using --json.",
      );
    }

    const localDir = await findLocalResourceDir({
      knockDir: this.projectConfig?.knockDir,
      subdir: RESOURCE_SUBDIRS.reusable_request,
      key: reusableRequestKey,
      jsonFile: REUSABLE_REQUEST_JSON,
    });

    if (!force) {
      const localNote = localDir
        ? `\nThe local directory at ${localDir} will also be removed so a later push does not create it again.`
        : "";
      const confirmed = await promptToConfirm(
        `WARNING: Archiving reusable request \`${reusableRequestKey}\` will affect ALL environments.${localNote} Continue?`,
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
