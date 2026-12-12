import { Args, Flags } from "@oclif/core";

import { UpsertSchemaResp } from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { formatError, formatErrors, SourceError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { formatErrorRespMessage, withSpinner } from "@/lib/helpers/request";
import { indentString } from "@/lib/helpers/string";
import * as Schema from "@/lib/marshal/schema";

export default class SchemaPush extends BaseCommand<typeof SchemaPush> {
  static summary =
    "Push one or more local item schemas to a Knock environment.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    all: Flags.boolean({
      summary: "Whether to push all schemas from the target schemas directory.",
    }),
    collection: Flags.string({
      summary: "The object collection key for object schemas.",
    }),
    "schemas-dir": CustomFlags.dirPath({
      summary: "The target schemas directory path.",
    }),
  };

  static args = {
    itemType: Args.string({
      required: false,
    }),
  };

  async run(): Promise<void> {
    const { args, flags } = this.props;

    if (flags.all && args.itemType) {
      return this.error(
        `itemType arg \`${args.itemType}\` cannot also be provided when using --all`,
      );
    }

    if (flags.all && flags.collection) {
      return this.error(
        "Flag --collection cannot be provided when using --all",
      );
    }

    return flags.all ? this.pushAllSchemas() : this.pushOneSchema();
  }

  async pushOneSchema(): Promise<void> {
    const { flags } = this.props;
    const { itemType, collection } = this.parseTarget();

    const schemasDirCtx = await this.getSchemasDirContext();
    const schemaFileCtx = await Schema.schemaFileContext(
      schemasDirCtx.abspath,
      itemType,
      collection,
    );

    const [schema, readErrors] = await Schema.readSchemaFile(schemaFileCtx);
    if (readErrors.length > 0) {
      this.error(formatErrors(readErrors, { prependBy: "\n\n" }));
    }

    let target: Schema.SchemaFileDataContext;
    try {
      target = Schema.validateSchemaFileTarget({
        ...schemaFileCtx,
        content: schema!,
      });
    } catch (error) {
      return this.error(
        formatError(
          new SourceError(
            (error as Error).message,
            schemaFileCtx.abspath,
            "ReadError",
          ),
        ),
      );
    }

    await this.pushSchema({
      ...target,
      content: Schema.prepareSchemaForPush(
        target.content,
        itemType,
        collection,
      ),
    });

    const scope = formatCommandScope(flags);
    this.log(`‣ Successfully pushed 1 schema to ${scope}`);
  }

  async pushAllSchemas(): Promise<void> {
    const schemasDirCtx = await this.getSchemasDirContext();
    const [schemas, readErrors] = await Schema.readAllSchemaFiles(
      schemasDirCtx.abspath,
    );

    if (readErrors.length > 0) {
      this.error(formatErrors(readErrors, { prependBy: "\n\n" }));
    }

    if (schemas.length === 0) {
      this.error(`No schema files found in ${schemasDirCtx.abspath}`);
    }

    for (const schema of schemas) {
      // eslint-disable-next-line no-await-in-loop
      await this.pushSchema({
        ...schema,
        content: Schema.prepareSchemaForPush(
          schema.content,
          schema.itemType,
          schema.collection,
        ),
      });
    }

    const schemaPaths = schemas.map((schema) => schema.abspath);
    const scope = formatCommandScope(this.props.flags);
    this.log(
      `‣ Successfully pushed ${schemas.length} schema file(s) to ${scope}:\n` +
        indentString(schemaPaths.join("\n"), 4),
    );
  }

  private async pushSchema(
    schema: Schema.SchemaFileDataContext,
  ): Promise<void> {
    try {
      const resp = await withSpinner<UpsertSchemaResp>(
        () =>
          this.apiV1.upsertSchema(
            this.props,
            schema.itemType,
            schema.content,
            schema.collection,
          ),
        { action: "‣ Pushing" },
      );

      if (!resp.data.schema) {
        throw new Error(formatErrorRespMessage(resp));
      }

      await Schema.writeSchemaFileFromData(schema, resp.data.schema);
    } catch (error) {
      const sourceError = new SourceError(
        (error as Error).message,
        schema.abspath,
        "ApiError",
      );
      this.error(formatError(sourceError));
    }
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

  private async getSchemasDirContext() {
    return this.props.flags["schemas-dir"]
      ? this.props.flags["schemas-dir"]
      : Schema.resolveSchemasDir(this.projectConfig, this.runContext.cwd);
  }
}
