import { Flags, ux } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import * as Schema from "@/lib/marshal/schema";

export default class SchemaList extends BaseCommand<typeof SchemaList> {
  static summary = "Display all item schemas for an environment.";

  static description = `
Lists the user, tenant and object schemas configured in an environment, with
the number of properties in each. A branch shows the schemas it inherits from
its parent environment.
`.trim();

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    "item-type": Flags.string({
      summary: "Only show schemas of this item type.",
      options: [...Schema.SCHEMA_ITEM_TYPES],
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.ListSchemaResp | void> {
    const { flags } = this.props;
    const itemType = flags["item-type"] as Schema.SchemaItemType | undefined;

    const resp = await withSpinner<ApiV1.ListSchemaResp>(() =>
      this.apiV1.listSchemas(this.props, { itemType }),
    );

    if (flags.json) return resp.data;

    this.render(resp.data);
  }

  render(data: ApiV1.ListSchemaResp): void {
    const { entries } = data;

    const scope = formatCommandScope(this.props.flags);
    this.log(`‣ Showing ${entries.length} schemas in ${scope}\n`);

    ux.table(entries, {
      item_type: {
        header: "Item type",
      },
      item_id: {
        header: "Collection",
        get: (entry) => entry.item_id || "-",
      },
      properties: {
        header: "Properties",
        get: (entry) => entry.properties?.length ?? 0,
      },
    });
  }
}
