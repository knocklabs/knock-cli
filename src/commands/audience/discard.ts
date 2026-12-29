import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope, formatScopeFlags } from "@/lib/helpers/command";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class AudienceDiscard extends BaseCommand<
  typeof AudienceDiscard
> {
  static summary =
    "Discard the uncommitted changes to an audience in a given environment.";

  static description = `
Discards the uncommitted changes to an audience, returning it to its last
committed version. Only the given environment is changed.

This cannot be undone. The API refuses the discard when the audience has never
been committed.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
    force: Flags.boolean({
      summary: "Skip the confirmation prompt.",
    }),
  };

  static args = {
    audienceKey: Args.string({
      required: true,
      description: "The key of the audience.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.DiscardAudienceResp | void> {
    const { args, flags } = this.props;
    const { audienceKey } = args;
    const scope = formatCommandScope(flags);

    if (flags.json && !flags.force) {
      this.error("Pass --force to discard changes when using --json.");
    }

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Discard the uncommitted changes to audience \`${audienceKey}\` in ${scope}? This cannot be undone.`,
        { requireInteractive: true },
      );
      if (!confirmed) {
        this.error("Discard cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.DiscardAudienceResp>(
      () => this.apiV1.discardAudience(this.props),
      { action: `‣ Discarding changes to audience \`${audienceKey}\`` },
    );

    if (flags.json) return resp.data;

    this.log(
      `‣ Successfully discarded the uncommitted changes to audience \`${audienceKey}\` in ${scope}. ` +
        `Run \`knock audience pull ${audienceKey} ${formatScopeFlags(
          flags,
        )}\` to update your local copy.`,
    );
  }
}
