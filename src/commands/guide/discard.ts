import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope, formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class GuideDiscard extends BaseCommand<typeof GuideDiscard> {
  static summary =
    "Discard the uncommitted changes to a guide in a given environment.";

  static description = `
Discards the uncommitted changes to a guide, returning it to its last
committed version. Only the given environment or branch is changed.

This cannot be undone. The API refuses the discard when the guide has never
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
    guideKey: Args.string({
      required: true,
      description: "The key of the guide.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.DiscardGuideResp | void> {
    const { args, flags } = this.props;
    const { guideKey } = args;
    const scope = formatCommandScope(flags);

    if (flags.json && !flags.force) {
      this.error("Pass --force to discard changes when using --json.");
    }

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Discard the uncommitted changes to guide \`${guideKey}\` in ${scope}? This cannot be undone.`,
        { requireInteractive: true },
      );
      if (!confirmed) {
        this.error("Discard cancelled.");
      }
    }

    const resp = await withSpinner<ApiV1.DiscardGuideResp>(
      () => this.apiV1.discardGuide(this.props),
      { action: `‣ Discarding changes to guide \`${guideKey}\`` },
    );

    if (flags.json) return resp.data;

    this.log(
      `‣ Successfully discarded the uncommitted changes to guide \`${guideKey}\` in ${scope}. ` +
        `Run \`knock guide pull ${guideKey} ${formatScopeFlags(
          flags,
        )}\` to update your local copy.`,
    );
  }
}
