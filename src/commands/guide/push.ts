import { Args, Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { formatError, formatErrors, SourceError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { merge } from "@/lib/helpers/object.isomorphic";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { indentString } from "@/lib/helpers/string";
import { spinner } from "@/lib/helpers/ux";
import * as Guide from "@/lib/marshal/guide";
import * as GuideGroup from "@/lib/marshal/guide-group";
import { WithAnnotation } from "@/lib/marshal/shared/types";

import GuideValidate from "./validate";

export default class GuidePush extends BaseCommand<typeof GuidePush> {
  static summary = "Push one or more guides from a local file system to Knock.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    all: Flags.boolean({
      summary:
        "Whether to push all guides from the target directory. Then pushes groups.json from that directory, if there is one.",
    }),
    "groups-only": Flags.boolean({
      summary:
        "Push only groups.json from the guides directory, not the guides. Use it to sync guide order and throttling to an environment the guides were promoted to.",
      dependsOn: ["all"],
      exclusive: ["commit", "allow-empty"],
    }),
    "guides-dir": CustomFlags.dirPath({
      summary:
        "The guides directory to push from. Use it with a guide key to push one guide, or with --all to push every guide in it.",
    }),
    commit: Flags.boolean({
      summary: "Push and commit the guide(s) at the same time",
    }),
    "commit-message": Flags.string({
      summary: "Use the given value as the commit message",
      char: "m",
      dependsOn: ["commit"],
    }),
    "allow-empty": CustomFlags.allowEmptyOnPush,
    force: CustomFlags.force,
  };

  static args = {
    guideKey: Args.string({
      required: false,
    }),
  };

  async run(): Promise<void> {
    const { flags } = this.props;

    // 1. First read all guide directories found for the given command.
    const target = await Guide.ensureValidCommandTarget(
      this.props,
      this.runContext,
      this.projectConfig,
    );

    // Guide groups live in groups.json in the guides directory, so they are
    // pushed only with --all. Check the file before pushing anything.
    const guideGroups =
      target.type === "guidesIndexDir"
        ? await this.readGuideGroups(target.context.abspath)
        : undefined;

    if (flags["groups-only"]) {
      if (!guideGroups) {
        return this.error(
          `No ${GuideGroup.GUIDE_GROUPS_JSON} found in ${target.context.abspath}`,
        );
      }

      return this.pushGuideGroups(target.context.abspath, guideGroups);
    }

    const [guides, readErrors] = await Guide.readAllForCommandTarget(target, {
      withExtractedFiles: true,
    });

    if (readErrors.length > 0) {
      this.error(formatErrors(readErrors, { prependBy: "\n\n" }));
    }

    if (guides.length === 0) {
      this.error(`No guide directories found in ${target.context.abspath}`);
    }

    // 2. Then validate them all ahead of pushing them.
    spinner.start(`‣ Validating`);

    const apiErrors = await GuideValidate.validateAll(
      this.apiV1,
      this.props as any, // Type assertion needed since validateAll expects GuideValidate props
      guides,
    );

    if (apiErrors.length > 0) {
      this.error(formatErrors(apiErrors, { prependBy: "\n\n" }));
    }

    spinner.stop();

    // 3. Finally push up each guide, abort on the first error.
    spinner.start(`‣ Pushing`);

    for (const guide of guides) {
      const props = merge(this.props, { flags: { annotate: true } });

      // eslint-disable-next-line no-await-in-loop
      const resp = await this.apiV1.upsertGuide<WithAnnotation>(props, {
        ...guide.content,
        key: guide.key,
      });

      if (isSuccessResp(resp)) {
        // Update the guide directory with the successfully pushed guide
        // payload from the server.
        // eslint-disable-next-line no-await-in-loop
        await Guide.writeGuideDirFromData(guide, resp.data.guide!, {
          withSchema: true,
        });
        continue;
      }

      const error = new SourceError(
        formatErrorRespMessage(resp),
        Guide.guideJsonPath(guide),
        "ApiError",
      );

      this.error(formatError(error));
    }

    spinner.stop();

    // 4. Display a success message.
    const guideKeys = guides.map((g) => g.key);
    const actioned = flags.commit ? "pushed and committed" : "pushed";

    const scope = formatCommandScope(flags);
    this.log(
      `‣ Successfully ${actioned} ${guides.length} guide(s) to ${scope}:\n` +
        indentString(guideKeys.join("\n"), 4),
    );

    // 5. Then sync guide groups, now that every guide they name is pushed.
    if (guideGroups) {
      await this.pushGuideGroups(target.context.abspath, guideGroups);
    }
  }

  private async readGuideGroups(
    guidesDirPath: string,
  ): Promise<GuideGroup.GuideGroupsFile | undefined> {
    const [file, errors] = await GuideGroup.readGuideGroupsFile(guidesDirPath);
    if (errors.length > 0) this.error(formatErrors(errors));

    return file;
  }

  /*
   * Pushes each guide group in groups.json. Guide group changes apply right
   * away and are never committed, so commit flags don't apply here.
   */
  private async pushGuideGroups(
    guidesDirPath: string,
    file: GuideGroup.GuideGroupsFile,
  ): Promise<void> {
    const { flags } = this.props;
    const filePath = GuideGroup.guideGroupsJsonPath(guidesDirPath);
    // The guide group API methods send only the environment and branch.
    const props = this.props;

    spinner.start(`‣ Pushing guide groups`);

    const pushed: GuideGroup.GuideGroupData[] = [];

    // Send each guide group as written, and let the API check that every
    // guide it names exists in the target.
    for (const [key, content] of Object.entries(file)) {
      // eslint-disable-next-line no-await-in-loop
      const resp = await this.apiV1.updateGuideGroup(
        props,
        key,
        GuideGroup.toGuideGroupInput(content),
      );
      if (!isSuccessResp(resp)) {
        this.failGuideGroup(key, formatErrorRespMessage(resp), filePath);
      }

      pushed.push(resp.data.guide_group);
    }

    // Write back what Knock holds, as guide push does for guides.
    if (pushed.length > 0) {
      await GuideGroup.writeGuideGroupsFile(guidesDirPath, pushed);
    }

    spinner.stop();

    // Guide group changes are live once pushed, so say so when the guides in
    // the same run were committed.
    const note = flags.commit
      ? "\nGuide group changes apply right away and are not committed."
      : "";

    this.log(
      `‣ Successfully pushed ${
        pushed.length
      } guide group(s) to ${formatCommandScope(flags)}:\n` +
        indentString(pushed.map((group) => group.key).join("\n"), 4) +
        note,
    );
  }

  private failGuideGroup(
    key: string,
    message: string,
    filePath: string,
  ): never {
    spinner.stop();
    const error = new SourceError(
      `guide group \`${key}\`: ${message}`,
      filePath,
      "ApiError",
    );
    return this.error(formatError(error));
  }
}
