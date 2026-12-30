import KnockMgmt from "@knocklabs/mgmt";
import type { PreferenceCategory } from "@knocklabs/mgmt/resources/preference-categories";
import { Args, ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatDateTime } from "@/lib/helpers/date";
import { ApiError } from "@/lib/helpers/error";
import { formatMgmtError } from "@/lib/helpers/request";
import { table } from "@/lib/helpers/table";
import { spinner } from "@/lib/helpers/ux";

export const toPreferenceCategoryApiError = (error: unknown): ApiError =>
  error instanceof KnockMgmt.APIError
    ? new ApiError(formatMgmtError(error), error.status, error.error?.code)
    : new ApiError((error as Error).message);

export default class PreferenceCategoryGet extends BaseCommand<
  typeof PreferenceCategoryGet
> {
  static summary =
    "Display a single preference category from the project. Preference categories are not tied to an environment.";

  static args = {
    categoryName: Args.string({
      required: true,
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<PreferenceCategory | void> {
    const { categoryName } = this.props.args;

    spinner.start("‣ Loading");

    let categories: PreferenceCategory[];
    try {
      ({ entries: categories } =
        await this.apiV1.mgmtClient.preferenceCategories.list());
    } catch (error) {
      spinner.stop();
      return ux.error(toPreferenceCategoryApiError(error));
    }

    spinner.stop();

    // There is no endpoint to fetch one category, so find it in the list. An
    // archived category can share its name with an active one: prefer that.
    const matches = categories.filter((c) => c.name === categoryName);
    const category = matches.find((c) => !c.archived_at) ?? matches[0];
    if (!category) {
      return this.error(`Preference category \`${categoryName}\` not found`);
    }

    if (this.props.flags.json) return category;

    this.log(`‣ Showing preference category \`${categoryName}\`\n`);

    table(
      [
        { key: "Name", value: category.name },
        { key: "Created at", value: formatDateTime(category.created_at) },
        { key: "Updated at", value: formatDateTime(category.updated_at) },
        ...(category.archived_at
          ? [
              {
                key: "Archived at",
                value: formatDateTime(category.archived_at),
              },
            ]
          : []),
      ],
      {
        key: { header: "Preference category", minWidth: 24 },
        value: { header: "", minWidth: 24 },
      },
    );
  }
}
