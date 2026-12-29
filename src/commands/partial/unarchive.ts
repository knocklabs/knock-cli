import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatScopeFlags } from "@/lib/helpers/command";
import { withSpinner } from "@/lib/helpers/request";

export default class PartialUnarchive extends BaseCommand<
  typeof PartialUnarchive
> {
  static summary = "Unarchive a partial (affects ALL environments).";

  static description = `
Restores an archived partial by its original key, along with every copy
archived with it in other environments. When the key was archived more than
once, the most recent archive is restored.
`;

  static flags = {
    environment: Flags.string({
      required: true,
      summary: "The environment to use.",
    }),
  };

  static args = {
    partialKey: Args.string({
      required: true,
      description: "The original key of the archived partial.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.UnarchivePartialResp | void> {
    const { args, flags } = this.props;
    const { partialKey } = args;
    const { json } = flags;

    const resp = await withSpinner<ApiV1.UnarchivePartialResp>(
      () => this.apiV1.unarchivePartial(this.props),
      { action: `‣ Unarchiving partial \`${partialKey}\`` },
    );

    if (json) return resp.data;

    this.log(
      `‣ Successfully unarchived partial \`${partialKey}\` across all environments. ` +
        `Run \`knock partial pull ${partialKey} ${formatScopeFlags(
          flags,
        )}\` to get a local copy.`,
    );
  }
}
