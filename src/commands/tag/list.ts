import type { Tag } from "@knocklabs/mgmt/resources/tags";
import { ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatDate } from "@/lib/helpers/date";
import { table } from "@/lib/helpers/table";
import { spinner } from "@/lib/helpers/ux";

import { toTagApiError } from "./get";

export default class TagList extends BaseCommand<typeof TagList> {
  static summary =
    "Display all tags in the project. Tags are not tied to an environment.";

  static enableJsonFlag = true;

  async run(): Promise<Tag[] | void> {
    spinner.start("‣ Loading");

    let tags: Tag[];
    try {
      ({ entries: tags } = await this.apiV1.mgmtClient.tags.list());
    } catch (error) {
      spinner.stop();
      return ux.error(toTagApiError(error));
    }

    spinner.stop();

    if (this.props.flags.json) return tags;

    this.log(`‣ Showing ${tags.length} tags\n`);

    table(tags as unknown as Record<string, unknown>[], {
      name: { header: "Name" },
      description: {
        header: "Description",
        get: (entry) => (entry.description as string | null) || "-",
      },
      color: {
        header: "Color",
        get: (entry) => (entry.color as string | null) || "-",
      },
      updated_at: {
        header: "Updated at",
        get: (entry) => formatDate(entry.updated_at as string),
      },
    });
  }
}
