import { Args, Flags, ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import {
  ApiError,
  formatErrors,
  isSoftFailableBulkError,
  SourceError,
} from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { indentString } from "@/lib/helpers/string";
import { spinner } from "@/lib/helpers/ux";
import * as GuideGroup from "@/lib/marshal/guide-group";

type PushResult = {
  key: string;
  status: "updated" | "unchanged";
  skippedKeys: string[];
};

export default class GuideGroupPush extends BaseCommand<typeof GuideGroupPush> {
  static summary =
    "Push one or more guide groups from a local file system to Knock.";

  static description =
    "Updates the guide group's display interval, preview URL, and display sequence in the target environment. The change applies right away, including in production, and is not committed or promoted. Guide keys in the display sequence that don't name a guide in the target environment (archived, or not promoted there yet) are skipped with a warning. Guides left out of the sequence go to the back as throttled.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    all: Flags.boolean({
      summary: "Whether to push all guide groups from the target directory.",
    }),
    "guide-groups-dir": CustomFlags.dirPath({
      summary: "The target directory path to find all guide groups to push.",
      dependsOn: ["all"],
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
    const { flags } = this.props;

    const target = await GuideGroup.ensureValidCommandTarget(
      this.props,
      this.runContext,
      this.projectConfig,
    );
    const [guideGroups, readErrors] = await GuideGroup.readAllForCommandTarget(
      target,
    );

    if (readErrors.length > 0) {
      this.error(formatErrors(readErrors, { prependBy: "\n\n" }));
    }

    if (guideGroups.length === 0) {
      // `knock pull` leaves an empty guide groups directory when the
      // environment has none, so pushing all of them is a no-op.
      if (target.type === "guideGroupsIndexDir") {
        this.log(
          `‣ No guide group directories found in ${target.context.abspath}, nothing to push`,
        );
        return;
      }

      this.error(
        `No guide group directories found in ${target.context.abspath}`,
      );
    }

    const invalid = guideGroups.flatMap((guideGroup) => {
      const errors = GuideGroup.validateGuideGroupContent(guideGroup.content);
      return errors.length > 0
        ? [
            new SourceError(
              errors.join("\n"),
              GuideGroup.guideGroupJsonPath(guideGroup),
            ),
          ]
        : [];
    });

    if (invalid.length > 0) {
      this.error(formatErrors(invalid, { prependBy: "\n\n" }));
    }

    spinner.start(`‣ Pushing`);

    const results: PushResult[] = [];
    for (const guideGroup of guideGroups) {
      // eslint-disable-next-line no-await-in-loop
      results.push(await this.pushOne(guideGroup));
    }

    spinner.stop();

    const scope = formatCommandScope(flags);
    for (const { key, skippedKeys } of results) {
      if (skippedKeys.length === 0) continue;

      ux.warn(
        `Skipped guides in \`${key}\` that aren't in ${scope} (archived, or not there yet): ${skippedKeys.join(
          ", ",
        )}. The local file was left as it is.`,
      );
    }

    const lines = results.map(({ key, status }) =>
      status === "unchanged" ? `${key} (unchanged)` : key,
    );
    this.log(
      `‣ Successfully pushed ${guideGroups.length} guide group(s) to ${scope}:\n` +
        indentString(lines.join("\n"), 4),
    );
  }

  private async pushOne(
    guideGroup: GuideGroup.GuideGroupDirData,
  ): Promise<PushResult> {
    const jsonPath = GuideGroup.guideGroupJsonPath(guideGroup);

    const remoteResp = await this.apiV1.getGuideGroup({
      ...this.props,
      args: { guideGroupKey: guideGroup.key },
    });
    if (!isSuccessResp(remoteResp)) {
      this.fail(
        remoteResp.status,
        formatErrorRespMessage(remoteResp),
        jsonPath,
      );
    }

    const { input, skippedKeys } = GuideGroup.reconcileWithRemote(
      GuideGroup.toGuideGroupInput(guideGroup.content),
      remoteResp.data,
    );

    let remote = remoteResp.data;
    let status: PushResult["status"] = "unchanged";

    if (!GuideGroup.isUnchangedFromRemote(input, remote)) {
      const resp = await this.apiV1.updateGuideGroup(
        this.props,
        guideGroup.key,
        input,
      );
      if (!isSuccessResp(resp)) {
        this.fail(resp.status, formatErrorRespMessage(resp), jsonPath);
      }

      remote = resp.data.guide_group;
      status = "updated";
    }

    // The local file can be shared by several environments, so keep the keys
    // that this environment doesn't have yet.
    if (skippedKeys.length === 0) {
      await GuideGroup.writeGuideGroupDirFromData(guideGroup, remote);
    }

    return { key: guideGroup.key, status, skippedKeys };
  }

  private fail(status: number, message: string, jsonPath: string): never {
    spinner.stop();

    // Let bulk `knock push` recognize gate and scope errors, so it can skip
    // guide groups and carry on.
    const apiError = new ApiError(message, status);
    if (isSoftFailableBulkError(apiError)) throw apiError;

    const sourceError = new SourceError(message, jsonPath, "ApiError");
    return this.error(formatErrors([sourceError]));
  }
}
