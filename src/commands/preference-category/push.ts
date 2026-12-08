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
import * as CategoryFile from "@/lib/marshal/preference-category";

import { toPreferenceCategoryApiError } from "./get";

export default class PreferenceCategoryPush extends BaseCommand<
  typeof PreferenceCategoryPush
> {
  static summary =
    "Push one or all preference categories from preference_categories.json in a local file system to the project. Preference categories are not tied to an environment.";

  static description =
    "Creates each preference category that doesn't exist yet. Categories missing from preference_categories.json are left as they are.";

  static flags = {
    all: Flags.boolean({
      summary:
        "Whether to push all preference categories in preference_categories.json.",
    }),
    "preference-categories-dir": CustomFlags.dirPath({
      summary:
        "The target directory path to find preference_categories.json in.",
    }),
  };

  static args = {
    categoryName: Args.string({
      required: false,
    }),
  };

  async run(): Promise<void> {
    const { args, flags } = this.props;

    if (flags.all && args.categoryName) {
      return this.error(
        `categoryName arg \`${args.categoryName}\` cannot also be provided when using --all`,
      );
    }

    if (!flags.all && !args.categoryName) {
      return this.error("Missing 1 required arg:\ncategoryName");
    }

    const dirPath =
      flags["preference-categories-dir"]?.abspath ??
      (
        await resolveResourceDir(
          this.projectConfig,
          "preference_category",
          this.runContext.cwd,
        )
      ).abspath;
    const filePath = CategoryFile.preferenceCategoriesJsonPath(dirPath);

    const [localNames, readErrors] =
      await CategoryFile.readPreferenceCategoriesFile(dirPath);
    if (readErrors.length > 0) {
      return this.error(formatErrors(readErrors));
    }

    if (!localNames) {
      return this.error(
        `No ${CategoryFile.PREFERENCE_CATEGORIES_JSON} found in ${dirPath}`,
      );
    }

    if (args.categoryName && !localNames.includes(args.categoryName)) {
      return this.error(
        `Preference category \`${args.categoryName}\` not found in ${filePath}`,
      );
    }

    const names = args.categoryName
      ? [args.categoryName]
      : [...new Set(localNames)];

    spinner.start("‣ Pushing");

    for (const name of names) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await this.apiV1.mgmtClient.preferenceCategories.upsert(name);
      } catch (error) {
        spinner.stop();

        if (isSoftFailableBulkError(error)) {
          throw toPreferenceCategoryApiError(error);
        }

        const message = `\`${name}\`: ${
          toPreferenceCategoryApiError(error).message
        }`;
        return this.error(
          formatError(new SourceError(message, filePath, "ApiError")),
        );
      }
    }

    spinner.stop();

    this.log(
      `‣ Successfully pushed ${names.length} preference category(s):\n` +
        indentString(names.join("\n"), 4),
    );
  }
}
