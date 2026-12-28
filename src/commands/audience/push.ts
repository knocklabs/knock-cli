import { Args, Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { formatError, formatErrors, SourceError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { indentString } from "@/lib/helpers/string";
import { spinner } from "@/lib/helpers/ux";
import * as Audience from "@/lib/marshal/audience";
import { WithAnnotation } from "@/lib/marshal/shared/types";

import AudienceValidate from "./validate";

export default class AudiencePush extends BaseCommand<typeof AudiencePush> {
  static summary =
    "Push one or more audiences from a local file system to Knock.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    all: Flags.boolean({
      summary: "Whether to push all audiences from the target directory.",
    }),
    "audiences-dir": CustomFlags.dirPath({
      summary:
        "The audiences directory to push from. Use it with an audience key to push one audience, or with --all to push every audience in it.",
    }),
    commit: Flags.boolean({
      summary: "Push and commit the audience(s) at the same time",
    }),
    "commit-message": Flags.string({
      summary: "Use the given value as the commit message",
      char: "m",
      dependsOn: ["commit"],
    }),
    force: CustomFlags.force,
  };

  static args = {
    audienceKey: Args.string({
      required: false,
    }),
  };

  async run(): Promise<void> {
    const { flags } = this.props;

    // 1. First read all audience directories found for the given command.
    const target = await Audience.ensureValidCommandTarget(
      this.props,
      this.runContext,
      this.projectConfig,
    );

    const [audiences, readErrors] = await Audience.readAllForCommandTarget(
      target,
    );

    if (readErrors.length > 0) {
      this.error(formatErrors(readErrors, { prependBy: "\n\n" }));
    }

    if (audiences.length === 0) {
      this.error(`No audience directories found in ${target.context.abspath}`);
    }

    // 2. Then validate them all ahead of pushing them.
    spinner.start(`‣ Validating`);

    const apiErrors = await AudienceValidate.validateAll(
      this.apiV1,
      this.props,
      audiences,
    );

    if (apiErrors.length > 0) {
      this.error(formatErrors(apiErrors, { prependBy: "\n\n" }));
    }

    spinner.stop();

    // 3. Finally push up each audience, abort on the first error.
    spinner.start(`‣ Pushing`);

    for (const audience of audiences) {
      try {
        // eslint-disable-next-line no-await-in-loop
        const resp = await this.apiV1.mgmtClient.audiences.upsert(
          audience.key,
          {
            environment: flags.environment,
            branch: flags.branch,
            annotate: true,
            commit: flags.commit,
            commit_message: flags["commit-message"],
            force: flags.force,
            audience: audience.content as {
              name: string;
              type: "static" | "dynamic";
            },
          },
        );

        // Update the audience directory with the successfully pushed audience
        // payload from the server.
        // The SDK doesn't include annotation types, but the API returns them when annotate=true
        // eslint-disable-next-line no-await-in-loop
        await Audience.writeAudienceDirFromData(
          audience,
          resp.audience as Audience.AudienceData<WithAnnotation>,
          { withSchema: true },
        );
      } catch (error) {
        const sourceError = new SourceError(
          (error as Error).message,
          Audience.audienceJsonPath(audience),
          "ApiError",
        );
        this.error(formatError(sourceError));
      }
    }

    spinner.stop();

    // 4. Display a success message.
    const audienceKeys = audiences.map((a) => a.key);
    const actioned = flags.commit ? "pushed and committed" : "pushed";

    const scope = formatCommandScope(flags);
    this.log(
      `‣ Successfully ${actioned} ${audiences.length} audience(s) to ${scope}:\n` +
        indentString(audienceKeys.join("\n"), 4),
    );
  }
}
