import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";

export default class ReusableRequestUnarchive extends BaseCommand<
  typeof ReusableRequestUnarchive
> {
  static summary = "Unarchive a reusable request (affects ALL environments).";

  static description = `
Restores an archived reusable request by its original key, along with every
copy archived with it in other environments. When the key was archived more
than once, the most recent archive is restored.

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
    reusableRequestKey: Args.string({
      required: true,
      description: "The original key of the archived reusable request.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.UnarchiveReusableRequestResp | void> {
    const { args, flags } = this.props;
    const { reusableRequestKey } = args;
    const { branch, json } = flags;

    if (branch) {
      this.error(
        `Unarchiving a reusable request affects every environment, so it can't run from the \`${branch}\` branch. ` +
          "Run `knock branch exit` and try again.",
      );
    }

    const resp = await withSpinner<ApiV1.UnarchiveReusableRequestResp>(
      () => this.apiV1.unarchiveReusableRequest(this.props),
      { action: `‣ Unarchiving reusable request \`${reusableRequestKey}\`` },
    );

    if (json) return resp.data;

    this.log(
      `‣ Successfully unarchived reusable request \`${reusableRequestKey}\` across all environments. ` +
        `Run \`knock reusable-request pull ${reusableRequestKey} ${formatScopeFlags(
          flags,
        )}\` to get a local copy.`,
    );
  }
}
