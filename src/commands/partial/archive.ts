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
import { PARTIAL_JSON } from "@/lib/marshal/partial";
import { RESOURCE_SUBDIRS } from "@/lib/resources";

export default class PartialArchive extends BaseCommand<typeof PartialArchive> {
  static summary = "Archive a partial (affects ALL environments).";

  static description = `
WARNING: Archiving a partial affects ALL environments, not only the one you
pass. The partial is archived in every environment and its key is freed, so a
new partial can use it. Restore it with \`knock partial unarchive\`.

Archiving can't target a branch. Run \`knock branch exit\` first if you are on
one.

If a local copy exists at <knock dir>/partials/<key>, that directory is
removed so a later push does not create the partial again.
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
    partialKey: Args.string({
      required: true,
      description: "The key of the partial to archive.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.ArchivePartialResp | void> {
    const { partialKey } = this.props.args;
    const { branch, force, json } = this.props.flags;

    if (branch) {
      this.error(
        `Archiving a partial affects every environment, so it can't run from the \`${branch}\` branch. ` +
          "Run `knock branch exit` and try again.",
      );
    }

    if (json && !force) {
      this.error("Pass --force to archive a partial when using --json.");
    }

    const localDir = await findLocalResourceDir({
      knockDir: this.projectConfig?.knockDir,
      subdir: RESOURCE_SUBDIRS.partial,
      key: partialKey,
      jsonFile: PARTIAL_JSON,
    });

    if (!force) {
      const localNote = localDir
        ? `\nThe local directory at ${localDir} will also be removed so a later push does not create it again.`
        : "";
      const confirmed = await promptToConfirm(
        `WARNING: Archiving partial \`${partialKey}\` will affect ALL environments.${localNote} Continue?`,
      );
      if (!confirmed) {
        this.error("Archive cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.ArchivePartialResp>(
      () => this.apiV1.archivePartial(this.props),
      { action: `‣ Archiving partial \`${partialKey}\`` },
    );

    const removal = await removeLocalResourceDir(localDir);
    if (!removal.removed && removal.error) {
      this.warn(
        `Could not remove local directory at ${localDir}. A later push will create this partial again. ${removal.error.message}`,
      );
    }

    const removedNote = removal.removed
      ? `Removed local directory at ${localDir} so a later push does not create it again.`
      : undefined;

    if (json) {
      if (removedNote) this.warn(removedNote);
      return resp.data;
    }

    this.log(
      `‣ Successfully archived partial \`${partialKey}\` across all environments. ` +
        `Run \`knock partial unarchive ${partialKey}\` to restore it.`,
    );
    if (removedNote) this.log(`‣ ${removedNote}`);
  }
}
