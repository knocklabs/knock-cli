import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope, formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";

export default class BroadcastUnarchive extends BaseCommand<
  typeof BroadcastUnarchive
> {
  static summary = "Unarchive a broadcast in a given environment.";

  static description = `
Restores an archived broadcast in a given environment or branch by its
original key. When the key was archived more than once, the most recent
archive is restored.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
    branch: CustomFlags.branch,
  };

  static args = {
    broadcastKey: Args.string({
      required: true,
      description: "The original key of the archived broadcast.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.UnarchiveBroadcastResp | void> {
    const { args, flags } = this.props;
    const { broadcastKey } = args;
    const { json } = flags;
    const scope = formatCommandScope(flags);

    const resp = await withSpinner<ApiV1.UnarchiveBroadcastResp>(
      () => this.apiV1.unarchiveBroadcast(this.props),
      { action: `‣ Unarchiving broadcast \`${broadcastKey}\`` },
    );

    if (json) return resp.data;

    this.log(
      `‣ Successfully unarchived broadcast \`${broadcastKey}\` in ${scope}. ` +
        `Run \`knock broadcast pull ${broadcastKey} ${formatScopeFlags(
          flags,
        )}\` to get a local copy.`,
    );
  }
}
