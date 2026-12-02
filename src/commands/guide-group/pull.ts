import * as path from "node:path";

import { Args, Flags, ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { ApiError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { resolveResourceDir } from "@/lib/helpers/project-config";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import * as GuideGroup from "@/lib/marshal/guide-group";
import {
  ensureResourceDirForTarget,
  GuideGroupDirContext,
  ResourceTarget,
} from "@/lib/run-context";

export default class GuideGroupPull extends BaseCommand<typeof GuideGroupPull> {
  static summary =
    "Pull one or more guide groups from an environment into a local file system.";

  static description =
    "A guide group holds an environment's display interval, preview URL, and the order guides are shown in. Each environment has one group, with the key `default`, so pull it once per environment you want to keep in sync.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    all: Flags.boolean({
      summary:
        "Whether to pull all guide groups from the specified environment.",
    }),
    "guide-groups-dir": CustomFlags.dirPath({
      summary: "The target directory path to pull all guide groups into.",
      dependsOn: ["all"],
    }),
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  static args = {
    guideGroupKey: Args.string({
      required: false,
      description:
        "The key of the guide group. Each environment has `default`.",
    }),
  };

  async run(): Promise<void> {
    const { args, flags } = this.props;

    if (flags.all && args.guideGroupKey) {
      return this.error(
        `guideGroupKey arg \`${args.guideGroupKey}\` cannot also be provided when using --all`,
      );
    }

    return flags.all ? this.pullAllGuideGroups() : this.pullOneGuideGroup();
  }

  async pullOneGuideGroup(): Promise<void> {
    const { args, flags } = this.props;

    const dirContext = await this.getGuideGroupDirContext();

    if (dirContext.exists) {
      this.log(`‣ Found \`${dirContext.key}\` at ${dirContext.abspath}`);
    } else {
      const prompt = `Create a new guide group directory \`${dirContext.key}\` at ${dirContext.abspath}?`;
      const input = flags.force || (await promptToConfirm(prompt));
      if (!input) return;
    }

    spinner.start("‣ Loading");

    const resp = await this.apiV1.getGuideGroup({
      ...this.props,
      args: { ...args, guideGroupKey: dirContext.key },
    });

    if (!isSuccessResp(resp)) {
      spinner.stop();
      return ux.error(new ApiError(formatErrorRespMessage(resp), resp.status));
    }

    await GuideGroup.writeGuideGroupDirFromData(dirContext, resp.data);
    spinner.stop();

    const action = dirContext.exists ? "updated" : "created";
    const scope = formatCommandScope(flags);
    this.log(
      `‣ Successfully ${action} \`${dirContext.key}\` at ${dirContext.abspath} using ${scope}`,
    );
  }

  async getGuideGroupDirContext(): Promise<GuideGroupDirContext> {
    const { guideGroupKey } = this.props.args;
    const { resourceDir, cwd: runCwd } = this.runContext;

    if (resourceDir) {
      const target: ResourceTarget = {
        commandId: BaseCommand.id,
        type: "guide_group",
        key: guideGroupKey,
      };

      return ensureResourceDirForTarget(
        resourceDir,
        target,
      ) as GuideGroupDirContext;
    }

    const dirCtx = await resolveResourceDir(
      this.projectConfig,
      "guide_group",
      runCwd,
    );

    if (guideGroupKey) {
      const dirPath = path.resolve(dirCtx.abspath, guideGroupKey);
      const exists = await GuideGroup.isGuideGroupDir(dirPath);

      return {
        type: "guide_group",
        key: guideGroupKey,
        abspath: dirPath,
        exists,
      };
    }

    return this.error("Missing 1 required arg:\nguideGroupKey");
  }

  async pullAllGuideGroups(): Promise<void> {
    const { flags } = this.props;

    const guideGroupsIndexDirCtx = await resolveResourceDir(
      this.projectConfig,
      "guide_group",
      this.runContext.cwd,
    );

    const targetDirCtx = flags["guide-groups-dir"] || guideGroupsIndexDirCtx;

    const prompt = targetDirCtx.exists
      ? `Pull latest guide groups into ${targetDirCtx.abspath}?\n  This will overwrite the contents of this directory.`
      : `Create a new guide groups directory at ${targetDirCtx.abspath}?`;

    const input = flags.force || (await promptToConfirm(prompt));
    if (!input) return;

    spinner.start(`‣ Loading`);

    // Each environment has a single guide group, so the list is not paginated.
    const resp = await this.apiV1.listGuideGroups(this.props);

    if (!isSuccessResp(resp)) {
      spinner.stop();
      return ux.error(new ApiError(formatErrorRespMessage(resp), resp.status));
    }

    await GuideGroup.writeGuideGroupsIndexDir(targetDirCtx, resp.data.entries);
    spinner.stop();

    const action = targetDirCtx.exists ? "updated" : "created";
    const scope = formatCommandScope(flags);
    this.log(
      `‣ Successfully ${action} the guide groups directory at ${targetDirCtx.abspath} using ${scope}`,
    );
  }
}
