import KnockMgmt from "@knocklabs/mgmt";
import type { Tag } from "@knocklabs/mgmt/resources/tags";
import { Args, ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatDateTime } from "@/lib/helpers/date";
import { ApiError } from "@/lib/helpers/error";
import { formatMgmtError } from "@/lib/helpers/request";
import { table } from "@/lib/helpers/table";
import { spinner } from "@/lib/helpers/ux";

export const toTagApiError = (error: unknown): ApiError =>
  error instanceof KnockMgmt.APIError
    ? new ApiError(formatMgmtError(error), error.status, error.error?.code)
    : new ApiError((error as Error).message);

export default class TagGet extends BaseCommand<typeof TagGet> {
  static summary =
    "Display a single tag from the project. Tags are not tied to an environment.";

  static args = {
    tagName: Args.string({
      required: true,
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<Tag | void> {
    const { tagName } = this.props.args;

    spinner.start("‣ Loading");

    let tags: Tag[];
    try {
      ({ entries: tags } = await this.apiV1.mgmtClient.tags.list());
    } catch (error) {
      spinner.stop();
      return ux.error(toTagApiError(error));
    }

    spinner.stop();

    // There is no endpoint to fetch one tag, so find it in the list.
    const tag = tags.find((t) => t.name === tagName);
    if (!tag) {
      return this.error(`Tag \`${tagName}\` not found`);
    }

    if (this.props.flags.json) return tag;

    this.log(`‣ Showing tag \`${tagName}\`\n`);

    table(
      [
        { key: "Name", value: tag.name },
        { key: "Description", value: tag.description || "-" },
        { key: "Color", value: tag.color || "-" },
        { key: "Created at", value: formatDateTime(tag.created_at) },
        { key: "Updated at", value: formatDateTime(tag.updated_at) },
      ],
      {
        key: { header: "Tag", minWidth: 24 },
        value: { header: "", minWidth: 24 },
      },
    );
  }
}
