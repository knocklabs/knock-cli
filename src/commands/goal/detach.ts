import { AttachmentDeleteResponse } from "@knocklabs/mgmt/resources/goals/attachments";
import { Args, Flags, ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { ApiError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import * as Goal from "@/lib/marshal/goal";

export default class GoalDetach extends BaseCommand<typeof GoalDetach> {
  static summary = "Detach a goal from a workflow, guide, or broadcast.";

  static description = `
Detaches a goal from a workflow, guide, or broadcast in the current
environment. The change goes live without a commit. A workflow's
\`goal_completed\` exit criteria stops exiting runs once its goal is detached.
`;

  static flags = {
    environment: CustomFlags.environment,
    ...Goal.goalResourceFlags,
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  static args = {
    goalKey: Args.string({
      required: true,
      description: "The key of the goal to detach.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<AttachmentDeleteResponse | void> {
    const { args, flags } = this.props;
    const { resourceType, resourceKey } = Goal.goalResourceFromFlags(flags);

    if (flags.json && !flags.force) {
      this.error("Pass --force to detach a goal when using --json.");
    }

    const environment =
      flags.environment ?? (await this.apiV1.getDefaultEnvironmentSlug());
    const target = `goal \`${args.goalKey}\` from ${resourceType} \`${resourceKey}\` in the \`${environment}\` environment`;

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Detach ${target}? This goes live without a commit.`,
      );
      if (!confirmed) {
        this.log("Detach cancelled.");
        return;
      }
    }

    spinner.start(`‣ Detaching goal \`${args.goalKey}\``);

    try {
      const resp = await this.apiV1.mgmtClient.goals.attachments.delete(
        resourceKey,
        {
          goal_key: args.goalKey,
          resource_type: resourceType,
          environment: flags.environment,
        },
      );

      spinner.stop();

      if (flags.json) return resp;

      this.log(`‣ Successfully detached ${target}.`);
    } catch (error) {
      spinner.stop();
      ux.error(new ApiError((error as Error).message));
    }
  }
}
