import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope, formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import {
  findLocalResourceDir,
  removeLocalResourceDir,
} from "@/lib/helpers/local-resource-dir";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";
import { BROADCAST_JSON } from "@/lib/marshal/broadcast";

type ArchiveBroadcastResult = ApiV1.ArchiveBroadcastResp & {
  local_dir_removed?: string;
};

export default class BroadcastArchive extends BaseCommand<
  typeof BroadcastArchive
> {
  static summary = "Archive a broadcast in a given environment.";

  static description = `
Archives a broadcast in a given environment or branch. A broadcast lives in
one environment, so no other environment is changed. Restore it with \`knock
broadcast unarchive\`.

If a local copy exists in <knock dir>/broadcasts/<key> (or in
--broadcasts-dir), that directory is removed so a later push does not create
the broadcast again. Any changes in it that you haven't pushed are lost.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
    branch: CustomFlags.branch,
    "broadcasts-dir": CustomFlags.dirPath({
      summary:
        "The directory to look in for a local copy of the broadcast. Defaults to the broadcasts directory in your knock dir.",
    }),
    force: Flags.boolean({
      summary:
        "Skip the confirmation prompt. A local copy of the broadcast, if found, is still removed.",
    }),
  };

  static args = {
    broadcastKey: Args.string({
      required: true,
      description: "The key of the broadcast to archive.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ArchiveBroadcastResult | void> {
    const { args, flags } = this.props;
    const { broadcastKey } = args;
    const { force, json } = flags;
    const scope = formatCommandScope(flags);

    if (json && !force) {
      this.error("Pass --force to archive a broadcast when using --json.");
    }

    const localDir = await findLocalResourceDir({
      projectConfig: this.projectConfig,
      resourceType: "broadcast",
      key: broadcastKey,
      jsonFile: BROADCAST_JSON,
      resourcesDir: flags["broadcasts-dir"],
    });

    if (!force) {
      const localNote = localDir
        ? `\nThe local directory at ${localDir} will also be removed so a later push does not create it again. Any changes in it that you haven't pushed will be lost.`
        : "";
      const confirmed = await promptToConfirm(
        `Archive broadcast \`${broadcastKey}\` in ${scope}?${localNote}`,
        { requireInteractive: true },
      );
      if (!confirmed) {
        this.error("Archive cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.ArchiveBroadcastResp>(
      () => this.apiV1.archiveBroadcast(this.props),
      { action: `‣ Archiving broadcast \`${broadcastKey}\`` },
    );

    const removal = await removeLocalResourceDir(localDir);
    if (!removal.removed && removal.error) {
      this.warn(
        `Could not remove local directory at ${localDir}. A later push will create this broadcast again. ${removal.error.message}`,
      );
    }

    if (json) {
      return removal.removed
        ? { ...resp.data, local_dir_removed: localDir }
        : resp.data;
    }

    this.log(
      `‣ Successfully archived broadcast \`${broadcastKey}\` in ${scope}. ` +
        `Run \`knock broadcast unarchive ${broadcastKey} ${formatScopeFlags(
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
