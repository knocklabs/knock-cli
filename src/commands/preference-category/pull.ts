import type { PreferenceCategory } from "@knocklabs/mgmt/resources/preference-categories";
import { Args, Flags, ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatErrors } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { resolveResourceDir } from "@/lib/helpers/project-config";
import { promptToConfirm, spinner } from "@/lib/helpers/ux";
import * as CategoryFile from "@/lib/marshal/preference-category";

import { toPreferenceCategoryApiError } from "./get";

export default class PreferenceCategoryPull extends BaseCommand<
  typeof PreferenceCategoryPull
> {
  static summary =
    "Pull one or all preference categories from the project into preference_categories.json in a local file system. Preference categories are not tied to an environment.";

  static flags = {
    all: Flags.boolean({
      summary:
        "Whether to pull all preference categories. Overwrites preference_categories.json in the target directory.",
    }),
    "preference-categories-dir": CustomFlags.dirPath({
      summary:
        "The target directory path to write preference_categories.json into.",
    }),
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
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

    // Read before loading so an invalid file stops a single-category pull
    // from overwriting the other names in it.
    const [localNames, readErrors] = flags.all
      ? [undefined, []]
      : await CategoryFile.readPreferenceCategoriesFile(dirPath);
    if (readErrors.length > 0) {
      return this.error(formatErrors(readErrors));
    }

    const prompt = flags.all
      ? `Pull all preference categories into ${filePath}?\n  This will overwrite the contents of this file.`
      : `Pull preference category \`${args.categoryName}\` into ${filePath}?`;
    const input = flags.force || (await promptToConfirm(prompt));
    if (!input) return;

    spinner.start("‣ Loading");

    let categories: PreferenceCategory[];
    try {
      ({ entries: categories } =
        await this.apiV1.mgmtClient.preferenceCategories.list());
    } catch (error) {
      spinner.stop();
      return ux.error(toPreferenceCategoryApiError(error));
    }

    const remoteNames = CategoryFile.activeCategoryNames(categories);

    if (flags.all) {
      await CategoryFile.writePreferenceCategoriesFile(dirPath, remoteNames);
      spinner.stop();
      this.log(
        `‣ Successfully pulled ${remoteNames.length} preference category(s) into ${filePath}`,
      );
      return;
    }

    const name = args.categoryName!;
    if (!remoteNames.includes(name)) {
      spinner.stop();
      return this.error(`Preference category \`${name}\` not found`);
    }

    const names = localNames ?? [];
    await CategoryFile.writePreferenceCategoriesFile(
      dirPath,
      names.includes(name) ? names : [...names, name],
    );
    spinner.stop();
    this.log(
      `‣ Successfully pulled preference category \`${name}\` into ${filePath}`,
    );
  }
}
