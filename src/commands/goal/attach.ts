import { GoalResourceAttachment } from "@knocklabs/mgmt/resources/goals/attachments";
import { Args, Flags, ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { ApiError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import * as Goal from "@/lib/marshal/goal";

export default class GoalAttach extends BaseCommand<typeof GoalAttach> {
  static summary = "Attach a goal to a workflow, guide, or broadcast.";

  static description = `
Attaches a goal to a workflow, guide, or broadcast in the current environment,
or updates the attribution window of an existing attachment. The attachment
goes live without a commit. A resource holds one goal, so this replaces any
other goal attached to it.

A workflow or guide must be committed in the environment first. A workflow's
\`goal_completed\` exit criteria only exits runs once a goal is attached.
`;

  static flags = {
    environment: CustomFlags.environment,
    ...Goal.goalResourceFlags,
    "attribution-window-days": Flags.integer({
      summary:
        "The number of days after a message is sent in which a goal completion is attributed to it.",
      min: 1,
      max: 30,
    }),
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  static args = {
    goalKey: Args.string({
      required: true,
      description: "The key of the goal to attach.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<GoalResourceAttachment | void> {
    const { args, flags } = this.props;
    const { resourceType, resourceKey } = Goal.goalResourceFromFlags(flags);

    if (flags.json && !flags.force) {
      this.error("Pass --force to attach a goal when using --json.");
    }

    const environment =
      flags.environment ?? (await this.apiV1.getDefaultEnvironmentSlug());
    const target = `goal \`${args.goalKey}\` to ${resourceType} \`${resourceKey}\` in the \`${environment}\` environment`;

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Attach ${target}? This goes live without a commit.`,
      );
      if (!confirmed) {
        this.log("Attach cancelled.");
        return;
      }
    }

    spinner.start(`‣ Attaching goal \`${args.goalKey}\``);

    try {
      const { attachment } =
        await this.apiV1.mgmtClient.goals.attachments.update(resourceKey, {
          goal_key: args.goalKey,
          resource_type: resourceType,
          attachment: {
            attribution_window_days: flags["attribution-window-days"],
          },
          environment: flags.environment,
        });

      spinner.stop();

      if (flags.json) return attachment;

      this.log(`‣ Successfully attached ${target}.`);
    } catch (error) {
      spinner.stop();
      ux.error(new ApiError((error as Error).message));
    }
  }
}
