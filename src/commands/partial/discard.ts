import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope, formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class PartialDiscard extends BaseCommand<typeof PartialDiscard> {
  static summary =
    "Discard the uncommitted changes to a partial in a given environment.";

  static description = `
Discards the uncommitted changes to a partial, returning it to its last
committed version. Only the given environment or branch is changed.

This cannot be undone. The API refuses the discard when the partial has never
been committed.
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
    partialKey: Args.string({
      required: true,
      description: "The key of the partial.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.DiscardPartialResp | void> {
    const { args, flags } = this.props;
    const { partialKey } = args;
    const scope = formatCommandScope(flags);

    if (flags.json && !flags.force) {
      this.error("Pass --force to discard changes when using --json.");
    }

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Discard the uncommitted changes to partial \`${partialKey}\` in ${scope}? This cannot be undone.`,
        { requireInteractive: true },
      );
      if (!confirmed) {
        this.error("Discard cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.DiscardPartialResp>(
      () => this.apiV1.discardPartial(this.props),
      { action: `‣ Discarding changes to partial \`${partialKey}\`` },
    );

    if (flags.json) return resp.data;

    this.log(
      `‣ Successfully discarded the uncommitted changes to partial \`${partialKey}\` in ${scope}. ` +
        `Run \`knock partial pull ${partialKey} ${formatScopeFlags(
          flags,
        )}\` to update your local copy.`,
    );
  }
}
