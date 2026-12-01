import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";

export default class GuideUnarchive extends BaseCommand<typeof GuideUnarchive> {
  static summary = "Unarchive a guide (affects ALL environments).";

  static description = `
Restores an archived guide by its original key, along with every copy archived
with it in other environments. When the key was archived more than once, the
most recent archive is restored.

The guide comes back inactive in every environment. Run \`knock guide activate\`
in each environment to turn it on again.

Unarchiving can't target a branch. Run \`knock branch exit\` first if you are on
one.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
    branch: CustomFlags.branch,
  };

  static args = {
    guideKey: Args.string({
      required: true,
      description: "The original key of the archived guide.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.UnarchiveGuideResp | void> {
    const { args, flags } = this.props;
    const { guideKey } = args;
    const { branch, json } = flags;

    if (branch) {
      this.error(
        `Unarchiving a guide affects every environment, so it can't run from the \`${branch}\` branch. ` +
          "Run `knock branch exit` and try again.",
      );
    }

    const resp = await withSpinner<ApiV1.UnarchiveGuideResp>(
      () => this.apiV1.unarchiveGuide(this.props),
      { action: `‣ Unarchiving guide \`${guideKey}\`` },
    );

    if (json) return resp.data;

    this.log(
      `‣ Successfully unarchived guide \`${guideKey}\` across all environments. ` +
        `It comes back inactive, so run \`knock guide activate ${guideKey} ${formatScopeFlags(
          flags,
        )}\` to turn it on again. ` +
        `Run \`knock guide pull ${guideKey} ${formatScopeFlags(
          flags,
        )}\` to get a local copy.`,
    );
  }
}
