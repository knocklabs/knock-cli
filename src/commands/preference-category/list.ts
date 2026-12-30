import type { PreferenceCategory } from "@knocklabs/mgmt/resources/preference-categories";
import { ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatDate } from "@/lib/helpers/date";
import { table } from "@/lib/helpers/table";
import { spinner } from "@/lib/helpers/ux";

import { toPreferenceCategoryApiError } from "./get";

export default class PreferenceCategoryList extends BaseCommand<
  typeof PreferenceCategoryList
> {
  static summary =
    "Display all preference categories in the project. Preference categories are not tied to an environment.";

  static enableJsonFlag = true;

  async run(): Promise<PreferenceCategory[] | void> {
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

    if (this.props.flags.json) return categories;

    this.log(`‣ Showing ${categories.length} preference categories\n`);

    table(categories as unknown as Record<string, unknown>[], {
      name: { header: "Name" },
      updated_at: {
        header: "Updated at",
        get: (entry) => formatDate(entry.updated_at as string),
      },
      archived_at: {
        header: "Archived at",
        get: (entry) =>
          entry.archived_at ? formatDate(entry.archived_at as string) : "",
      },
    });
  }
}
