import { Args, Flags, ux } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { ApiError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { formatErrorRespMessage, withSpinner } from "@/lib/helpers/request";
import * as Schema from "@/lib/marshal/schema";

export default class SchemaGet extends BaseCommand<typeof SchemaGet> {
  static summary = "Display a single item schema from an environment.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    collection: Flags.string({
      summary: "The object collection key, required when itemType is `object`.",
    }),
  };

  static args = {
    itemType: Args.string({
      required: true,
      description: "The schema's item type: user, tenant or object.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<Schema.SchemaData | void> {
    const { flags } = this.props;
    const { itemType, collection } = this.parseTarget();

    const resp = await withSpinner<ApiV1.GetSchemaResp>(() =>
      this.apiV1.getSchema(this.props, itemType, collection),
    );

    if (!resp.data.schema) {
      return ux.error(new ApiError(formatErrorRespMessage(resp)));
    }

    if (flags.json) return resp.data.schema;

    this.render(resp.data.schema);
  }

  render(schema: Schema.SchemaData): void {
    const properties = schema.properties ?? [];
    const label =
      schema.item_type === "object"
        ? `object \`${schema.item_id}\``
        : `\`${schema.item_type}\``;

    const scope = formatCommandScope(this.props.flags);
    this.log(
      `‣ Showing ${label} schema with ${properties.length} properties in ${scope}\n`,
    );

    ux.table(properties, {
      key: {
        header: "Key",
      },
      type: {
        header: "Type",
        get: (property) => formatPropertyType(property),
      },
      visible: {
        header: "Visible",
        get: (property) => (property.visible === false ? "No" : "Yes"),
      },
      description: {
        header: "Description",
        get: (property) => property.description || "-",
      },
    });
  }

  private parseTarget(): {
    itemType: Schema.SchemaItemType;
    collection?: string;
  } {
    try {
      return Schema.parseSchemaCommandTarget(
        this.props.args.itemType,
        this.props.flags.collection,
      );
    } catch (error) {
      return this.error((error as Error).message);
    }
  }
}

const formatPropertyType = (property: Schema.SchemaProperty): string => {
  if (!property.type) return "-";
  if (property.type === "array" && property.item_type) {
    return `array<${property.item_type}>`;
  }

  return property.type;
};
