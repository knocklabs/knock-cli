import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class BroadcastArchive extends BaseCommand<
  typeof BroadcastArchive
> {
  static summary = "Archive a broadcast in a given environment.";

  static description = `
Archives a broadcast in a given environment or branch. A broadcast lives in
one environment, so no other environment is changed. Restore it with \`knock
broadcast unarchive\`.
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
    broadcastKey: Args.string({
      required: true,
      description: "The key of the broadcast to archive.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.ArchiveBroadcastResp | void> {
    const { args, flags } = this.props;
    const { broadcastKey } = args;
    const scope = formatCommandScope(flags);

    if (flags.json && !flags.force) {
      this.error("Pass --force to archive a broadcast when using --json.");
    }

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Archive broadcast \`${broadcastKey}\` in ${scope}?`,
      );
      if (!confirmed) {
        this.error("Archive cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.ArchiveBroadcastResp>(
      () => this.apiV1.archiveBroadcast(this.props),
      { action: `‣ Archiving broadcast \`${broadcastKey}\`` },
    );

    if (flags.json) return resp.data;

    this.log(
      `‣ Successfully archived broadcast \`${broadcastKey}\` in ${scope}. ` +
        `Run \`knock broadcast unarchive ${broadcastKey}\` to restore it.`,
    );
  }
}
