import type { Tag } from "@knocklabs/mgmt/resources/tags";
import { Args, Flags, ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatErrors } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { resolveResourceDir } from "@/lib/helpers/project-config";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import * as TagFile from "@/lib/marshal/tag";

import { toTagApiError } from "./get";

export default class TagPull extends BaseCommand<typeof TagPull> {
  static summary =
    "Pull one or all tags from the project into tags.json in a local file system. Tags are not tied to an environment.";

  static flags = {
    all: Flags.boolean({
      summary:
        "Whether to pull all tags. Overwrites tags.json in the target directory.",
    }),
    "tags-dir": CustomFlags.dirPath({
      summary: "The target directory path to write tags.json into.",
    }),
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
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

    // Read before loading so an invalid file stops a single-tag pull from
    // overwriting the other entries in it.
    const [localFile, readErrors] = flags.all
      ? [undefined, []]
      : await TagFile.readTagsFile(tagsDirPath);
    if (readErrors.length > 0) {
      return this.error(formatErrors(readErrors));
    }

    const prompt = flags.all
      ? `Pull all tags into ${filePath}?\n  This will overwrite the contents of this file.`
      : `Pull tag \`${args.tagName}\` into ${filePath}?`;
    const input = flags.force || (await promptToConfirm(prompt));
    if (!input) return;

    spinner.start("‣ Loading");

    let tags: Tag[];
    try {
      ({ entries: tags } = await this.apiV1.mgmtClient.tags.list());
    } catch (error) {
      spinner.stop();
      return ux.error(toTagApiError(error));
    }

    if (flags.all) {
      await TagFile.writeTagsFile(tagsDirPath, TagFile.buildTagsFile(tags));
      spinner.stop();
      this.log(`‣ Successfully pulled ${tags.length} tag(s) into ${filePath}`);
      return;
    }

    const tag = tags.find((t) => t.name === args.tagName);
    if (!tag) {
      spinner.stop();
      return this.error(`Tag \`${args.tagName}\` not found`);
    }

    await TagFile.writeTagsFile(tagsDirPath, {
      ...localFile,
      [tag.name]: TagFile.toTagContent(tag),
    });
    spinner.stop();
    this.log(`‣ Successfully pulled tag \`${tag.name}\` into ${filePath}`);
  }
}
