import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope, formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class BroadcastCancel extends BaseCommand<
  typeof BroadcastCancel
> {
  static summary = "Cancel a scheduled broadcast in a given environment.";

  static description = `
Cancels a broadcast that was scheduled with \`knock broadcast send --send-at\`.
The broadcast returns to draft, so it can be edited and sent or scheduled
again. A broadcast that has already been sent cannot be cancelled.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
    branch: CustomFlags.branch,
    force: Flags.boolean({
      summary: "Skip the confirmation prompt.",
    }),
  };

  static args = {
    broadcastKey: Args.string({
      required: true,
      description: "The key of the broadcast to cancel.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.CancelBroadcastResp | void> {
    const { args, flags } = this.props;
    const { broadcastKey } = args;
    const scope = formatCommandScope(flags);

    if (flags.json && !flags.force) {
      this.error("Pass --force to cancel a broadcast when using --json.");
    }

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Cancel the scheduled send of broadcast \`${broadcastKey}\` in ${scope}? It will return to draft.`,
        { requireInteractive: true },
      );
      if (!confirmed) {
        this.error("Cancel aborted.");
      }
    }

    const resp = await withSpinner<ApiV1.CancelBroadcastResp>(
      () => this.apiV1.cancelBroadcast(this.props),
      { action: `‣ Cancelling broadcast \`${broadcastKey}\`` },
    );

    if (flags.json) return resp.data;

    this.log(
      `‣ Successfully cancelled the scheduled send of broadcast \`${broadcastKey}\` in ${scope}. ` +
        `It is back in draft. Run \`knock broadcast send ${broadcastKey} ${formatScopeFlags(
          flags,
        )} --send-at <ISO 8601 datetime>\` to schedule it again.`,
    );
  }
}
