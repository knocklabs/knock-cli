import { Args, Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import {
  formatError,
  formatErrors,
  isSoftFailableBulkError,
  SourceError,
} from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { resolveResourceDir } from "@/lib/helpers/project-config";
import { indentString } from "@/lib/helpers/string";
import { spinner } from "@/lib/helpers/ux";
import * as TagFile from "@/lib/marshal/tag";

import { toTagApiError } from "./get";

export default class TagPush extends BaseCommand<typeof TagPush> {
  static summary =
    "Push one or all tags from tags.json in a local file system to the project. Tags are not tied to an environment.";

  static description =
    "Creates each tag that doesn't exist yet and updates the description and color of each one that does. Tags missing from tags.json are left as they are.";

  static flags = {
    all: Flags.boolean({
      summary: "Whether to push all tags in tags.json.",
    }),
    "tags-dir": CustomFlags.dirPath({
      summary: "The target directory path to find tags.json in.",
    }),
  };

  static args = {
    tagName: Args.string({
      required: false,
    }),
  };

  async run(): Promise<void> {
    const { args, flags } = this.props;

    if (flags.all && args.tagName) {
      return this.error(
        `tagName arg \`${args.tagName}\` cannot also be provided when using --all`,
      );
    }

    if (!flags.all && !args.tagName) {
      return this.error("Missing 1 required arg:\ntagName");
    }

    const tagsDirPath =
      flags["tags-dir"]?.abspath ??
      (await resolveResourceDir(this.projectConfig, "tag", this.runContext.cwd))
        .abspath;
    const filePath = TagFile.tagsJsonPath(tagsDirPath);

    const [tagsFile, readErrors] = await TagFile.readTagsFile(tagsDirPath);
    if (readErrors.length > 0) {
      return this.error(formatErrors(readErrors));
    }

    if (!tagsFile) {
      return this.error(`No ${TagFile.TAGS_JSON} found in ${tagsDirPath}`);
    }

    if (args.tagName && !Object.hasOwn(tagsFile, args.tagName)) {
      return this.error(`Tag \`${args.tagName}\` not found in ${filePath}`);
    }

    const tagNames = args.tagName ? [args.tagName] : Object.keys(tagsFile);

    spinner.start("‣ Pushing");

    for (const name of tagNames) {
      const { description, color } = tagsFile[name];

      try {
        // Both fields are always sent: the API sets an omitted one to null.
        // eslint-disable-next-line no-await-in-loop
        await this.apiV1.mgmtClient.tags.upsert(name, {
          tag: { description: description ?? null, color: color ?? null },
        });
      } catch (error) {
        spinner.stop();

        if (isSoftFailableBulkError(error)) {
          throw toTagApiError(error);
        }

        const message = `\`${name}\`: ${toTagApiError(error).message}`;
        return this.error(
          formatError(new SourceError(message, filePath, "ApiError")),
        );
      }
    }

    spinner.stop();

    this.log(
      `‣ Successfully pushed ${tagNames.length} tag(s):\n` +
        indentString(tagNames.join("\n"), 4),
    );
  }
}
