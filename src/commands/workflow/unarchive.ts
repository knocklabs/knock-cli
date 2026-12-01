import { Args, Flags } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatScopeFlags } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";

export default class WorkflowUnarchive extends BaseCommand<
  typeof WorkflowUnarchive
> {
  static summary = "Unarchive a workflow (affects ALL environments).";

  static description = `
Restores an archived workflow by its original key, along with every copy
archived with it in other environments. When the key was archived more than
once, the most recent archive is restored.

The workflow comes back inactive in every environment. Run \`knock workflow
activate\` in each environment to turn it on again.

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
    workflowKey: Args.string({
      required: true,
      description: "The original key of the archived workflow.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.UnarchiveWorkflowResp | void> {
    const { args, flags } = this.props;
    const { workflowKey } = args;
    const { branch, json } = flags;

    if (branch) {
      this.error(
        `Unarchiving a workflow affects every environment, so it can't run from the \`${branch}\` branch. ` +
          "Run `knock branch exit` and try again.",
      );
    }

    const resp = await withSpinner<ApiV1.UnarchiveWorkflowResp>(
      () => this.apiV1.unarchiveWorkflow(this.props),
      { action: `‣ Unarchiving workflow \`${workflowKey}\`` },
    );

    if (json) return resp.data;

    this.log(
      `‣ Successfully unarchived workflow \`${workflowKey}\` across all environments. ` +
        `It comes back inactive, so run \`knock workflow activate ${workflowKey} ${formatScopeFlags(
          flags,
        )}\` to turn it on again. ` +
        `Run \`knock workflow pull ${workflowKey} ${formatScopeFlags(
          flags,
        )}\` to get a local copy.`,
    );
  }
}
