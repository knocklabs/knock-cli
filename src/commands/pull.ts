import * as path from "node:path";

import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { runBulkResourceCommand } from "@/lib/helpers/bulk-soft-fail";
import * as CustomFlags from "@/lib/helpers/flag";
import { DirContext } from "@/lib/helpers/fs";
import { resolveKnockDir } from "@/lib/helpers/project-config";
import { promptToConfirm } from "@/lib/helpers/ux";
import {
  ALL_RESOURCE_TYPES,
  buildBulkPullArgs,
  BulkPullFlags,
  BulkResourceType,
  RESOURCE_DIR_FLAGS,
  RESOURCE_SUBDIRS,
} from "@/lib/resources";

import AudiencePull from "./audience/pull";
import GoalPull from "./goal/pull";
import GuidePull from "./guide/pull";
import EmailLayoutPull from "./layout/pull";
import MessageTypePull from "./message-type/pull";
import PartialPull from "./partial/pull";
import PreferenceCategoryPull from "./preference-category/pull";
import ReusableRequestPull from "./reusable-request/pull";
import TagPull from "./tag/pull";
import TranslationPull from "./translation/pull";
import WorkflowPull from "./workflow/pull";

export default class Pull extends BaseCommand<typeof Pull> {
  static summary =
    "Pull all resources from an environment into a local file system.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    "knock-dir": CustomFlags.dirPath({
      summary: "The target directory path to pull all resources into.",
      required: false,
    }),
    "hide-uncommitted-changes": Flags.boolean({
      summary: "Hide any uncommitted changes.",
    }),
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  public async run(): Promise<void> {
    const { flags } = this.props;

    // Resolve knock directory: flag takes precedence, otherwise use knock.json
    const targetDirCtx = await resolveKnockDir(
      flags["knock-dir"],
      this.projectConfig,
    );

    if (!targetDirCtx) {
      this.error(
        "No knock directory specified. Either provide --knock-dir flag or run `knock init` to create a knock.json configuration file.",
      );
    }

    const prompt = targetDirCtx.exists
      ? `Pull latest resources into ${targetDirCtx.abspath}?\n  This will overwrite the contents of this directory.`
      : `Create a new resources directory at ${targetDirCtx.abspath}?`;

    const input = flags.force || (await promptToConfirm(prompt));
    if (!input) return;

    for (const resourceType of ALL_RESOURCE_TYPES) {
      // eslint-disable-next-line no-await-in-loop
      await runResourcePullCommand(resourceType, targetDirCtx, flags);
    }
  }
}

const runResourcePullCommand = async (
  resourceType: BulkResourceType,
  targetDirCtx: DirContext,
  flags: BulkPullFlags,
): Promise<void> => {
  const subdirPath = path.resolve(
    targetDirCtx.abspath,
    RESOURCE_SUBDIRS[resourceType],
  );
  const args = [
    ...buildBulkPullArgs(resourceType, flags),
    RESOURCE_DIR_FLAGS[resourceType],
    subdirPath,
  ];

  // Soft-fail only for gate/scope errors (see isSoftFailableBulkError), so
  // validation failures still abort the rest of `knock pull`.
  return runBulkResourceCommand(resourceType, () => {
    switch (resourceType) {
      case "audience":
        return AudiencePull.run(args);

      case "email_layout":
        return EmailLayoutPull.run(args);

      case "reusable_request":
        return ReusableRequestPull.run(args);

      case "partial":
        return PartialPull.run(args);

      // TODO(KNO-9451): Include translation in the knock pull
      case "translation":
        return TranslationPull.run(args);

      case "workflow":
        return WorkflowPull.run(args);

      case "message_type":
        return MessageTypePull.run(args);

      case "guide":
        return GuidePull.run(args);

      case "goal":
        return GoalPull.run(args);

      case "tag":
        return TagPull.run(args);

      case "preference_category":
        return PreferenceCategoryPull.run(args);

      default: {
        const invalidResourceType: never = resourceType;
        throw new Error(`Unknown resource type: ${invalidResourceType}`);
      }
    }
  });
};
