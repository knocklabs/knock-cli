import * as path from "node:path";

import { Args, Flags, ux } from "@oclif/core";
import * as fs from "fs-extra";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { ApiError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { merge } from "@/lib/helpers/object.isomorphic";
import { MAX_PAGINATION_LIMIT, PageInfo } from "@/lib/helpers/page";
import { resolveResourceDir } from "@/lib/helpers/project-config";
import {
  formatErrorRespMessage,
  isSuccessResp,
  withSpinner,
} from "@/lib/helpers/request";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import * as Guide from "@/lib/marshal/guide";
import * as GuideGroup from "@/lib/marshal/guide-group";
import { WithAnnotation } from "@/lib/marshal/shared/types";
import {
  ensureResourceDirForTarget,
  GuideDirContext,
  ResourceTarget,
} from "@/lib/run-context";

export default class GuidePull extends BaseCommand<typeof GuidePull> {
  static summary =
    "Pull one or more guides from an environment into a local file system.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    all: Flags.boolean({
      summary:
        "Whether to pull all guides from the specified environment. Also writes the environment's guide groups (guide order and throttling) to groups.json in the guides directory.",
    }),
    "guides-dir": CustomFlags.dirPath({
      summary: "The target directory path to pull all guides into.",
      dependsOn: ["all"],
    }),
    "hide-uncommitted-changes": Flags.boolean({
      summary: "Hide any uncommitted changes.",
    }),
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  static args = {
    guideKey: Args.string({
      required: false,
    }),
  };

  async run(): Promise<void> {
    const { args, flags } = this.props;

    if (flags.all && args.guideKey) {
      return this.error(
        `guideKey arg \`${args.guideKey}\` cannot also be provided when using --all`,
      );
    }

    return flags.all ? this.pullAllGuides() : this.pullOneGuide();
  }

  async pullOneGuide(): Promise<void> {
    const { flags } = this.props;

    const dirContext = await this.getGuideDirContext();

    if (dirContext.exists) {
      this.log(`‣ Found \`${dirContext.key}\` at ${dirContext.abspath}`);
    } else {
      const prompt = `Create a new guide directory \`${dirContext.key}\` at ${dirContext.abspath}?`;
      const input = flags.force || (await promptToConfirm(prompt));
      if (!input) return;
    }

    const resp = await withSpinner<ApiV1.GetGuideResp<WithAnnotation>>(() => {
      const props = merge(this.props, {
        args: { guideKey: dirContext.key },
        flags: { annotate: true },
      });
      return this.apiV1.getGuide(props);
    });

    await Guide.writeGuideDirFromData(dirContext, resp.data, {
      withSchema: true,
    });

    const action = dirContext.exists ? "updated" : "created";
    const scope = formatCommandScope(flags);
    this.log(
      `‣ Successfully ${action} \`${dirContext.key}\` at ${dirContext.abspath} using ${scope}`,
    );
  }

  async pullAllGuides(): Promise<void> {
    const { flags } = this.props;

    const guidesIndexDirCtx = await resolveResourceDir(
      this.projectConfig,
      "guide",
      this.runContext.cwd,
    );

    const targetDirCtx = flags["guides-dir"] || guidesIndexDirCtx;

    const prompt = targetDirCtx.exists
      ? `Pull latest guides into ${targetDirCtx.abspath}?\n  This will overwrite the contents of this directory.`
      : `Create a new guides directory at ${targetDirCtx.abspath}?`;

    const input = flags.force || (await promptToConfirm(prompt));
    if (!input) return;

    spinner.start(`‣ Loading`);

    const guides = await this.listAllGuides();
    const [guideGroups, guideGroupsError] = await this.listAllGuideGroups();

    // Writing the guides prunes anything in the directory that isn't a guide,
    // so keep the current groups.json if guide groups couldn't be listed.
    const groupsJsonPath = GuideGroup.guideGroupsJsonPath(targetDirCtx.abspath);
    const keptGroupsJson =
      !guideGroups && (await fs.pathExists(groupsJsonPath))
        ? await fs.readFile(groupsJsonPath)
        : undefined;

    await Guide.writeGuidesIndexDir(targetDirCtx, guides, {
      withSchema: true,
    });

    if (guideGroups) {
      // With uncommitted changes hidden, some guides may not have been pulled.
      const pulledGuideGroups = flags["hide-uncommitted-changes"]
        ? guideGroups.map((group) =>
            GuideGroup.withOnlyGuideKeys(
              group,
              guides.map((guide) => guide.key),
            ),
          )
        : guideGroups;

      await GuideGroup.writeGuideGroupsFile(
        targetDirCtx.abspath,
        pulledGuideGroups,
      );
    } else if (keptGroupsJson) {
      await fs.outputFile(groupsJsonPath, keptGroupsJson);
    }

    spinner.stop();

    // Guide groups need their own access, so a failure there doesn't stop the
    // guides from being pulled.
    if (guideGroupsError) {
      ux.warn(
        `Couldn't pull guide groups: ${guideGroupsError} ${GuideGroup.GUIDE_GROUPS_JSON} was left as it is.`,
      );
    }

    const action = targetDirCtx.exists ? "updated" : "created";
    const scope = formatCommandScope(flags);
    this.log(
      `‣ Successfully ${action} the guides directory at ${targetDirCtx.abspath} using ${scope}`,
    );
  }

  // Each environment has a single guide group, so the list is not paginated.
  async listAllGuideGroups(): Promise<
    [GuideGroup.GuideGroupData[], undefined] | [undefined, string]
  > {
    const resp = await this.apiV1.listGuideGroups(this.props);

    return isSuccessResp(resp)
      ? [resp.data.entries, undefined]
      : [undefined, formatErrorRespMessage(resp)];
  }

  async listAllGuides(
    pageParams: Partial<PageInfo> = {},
    guidesFetchedSoFar: Guide.GuideData<WithAnnotation>[] = [],
  ): Promise<Guide.GuideData<WithAnnotation>[]> {
    const props = merge(this.props, {
      flags: {
        ...pageParams,
        annotate: true,
        limit: MAX_PAGINATION_LIMIT,
      },
    });

    const resp = await this.apiV1.listGuides<WithAnnotation>(props);
    if (!isSuccessResp(resp)) {
      const message = formatErrorRespMessage(resp);
      this.error(new ApiError(message));
    }

    const { entries, page_info: pageInfo } = resp.data;
    const guides = [...guidesFetchedSoFar, ...entries];

    return pageInfo.after
      ? this.listAllGuides({ after: pageInfo.after }, guides)
      : guides;
  }

  async getGuideDirContext(): Promise<GuideDirContext> {
    const { guideKey } = this.props.args;
    const { resourceDir, cwd: runCwd } = this.runContext;

    // Inside an existing resource dir, use it if valid for the target guide.
    if (resourceDir) {
      const target: ResourceTarget = {
        commandId: BaseCommand.id,
        type: "guide",
        key: guideKey,
      };

      return ensureResourceDirForTarget(resourceDir, target) as GuideDirContext;
    }

    const guidesIndexDirCtx = await resolveResourceDir(
      this.projectConfig,
      "guide",
      runCwd,
    );

    // Not inside any existing guide directory, which means either create a
    // new guide directory in the cwd, or update it if there is one already.
    if (guideKey) {
      const dirPath = path.resolve(guidesIndexDirCtx.abspath, guideKey);
      const exists = await Guide.isGuideDir(dirPath);

      return {
        type: "guide",
        key: guideKey,
        abspath: dirPath,
        exists,
      };
    }

    // Not in any guide directory, nor a guide key arg was given so error.
    return this.error("Missing 1 required arg:\nguideKey");
  }
}
