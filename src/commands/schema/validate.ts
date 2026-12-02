import { Args, Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { formatErrors, SourceError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { indentString } from "@/lib/helpers/string";
import { spinner } from "@/lib/helpers/ux";
import * as Schema from "@/lib/marshal/schema";

type SchemaValidationResult = {
  item_type: Schema.SchemaItemType;
  collection: string | null;
  path: string;
  required_permissions: string[];
};

export default class SchemaValidate extends BaseCommand<typeof SchemaValidate> {
  static summary =
    "Validate one or more local item schemas against a Knock environment.";

  static description = `
Checks each local schema file with the API without saving any changes, and
shows the permissions a push of that file would need. No permissions means the
file matches the environment's current schema.
`.trim();

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
    all: Flags.boolean({
      summary:
        "Whether to validate all schemas from the target schemas directory.",
    }),
    collection: Flags.string({
      summary: "The object collection key, required when itemType is `object`.",
    }),
    "schemas-dir": CustomFlags.dirPath({
      summary: "The target schemas directory path.",
    }),
  };

  static args = {
    itemType: Args.string({
      required: false,
      description: "The schema's item type: user, tenant or object.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<SchemaValidationResult[] | void> {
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

    // 1. Read the schema file(s) for the given command.
    const schemas = flags.all
      ? await this.readAllSchemas()
      : [await this.readOneSchema()];

    // 2. Validate each schema with the API.
    spinner.start("‣ Validating");
    const [results, apiErrors] = await this.validateAll(schemas);
    spinner.stop();

    if (apiErrors.length > 0) {
      this.error(formatErrors(apiErrors, { prependBy: "\n\n" }));
    }

    if (flags.json) return results;

    // 3. Display a success message.
    const scope = formatCommandScope(flags);
    const lines = results.map(
      (result) =>
        `${result.path}\n` +
        indentString(
          `Required permissions: ${
            result.required_permissions.length > 0
              ? result.required_permissions.join(", ")
              : "none (no changes)"
          }`,
          4,
        ),
    );

    this.log(
      `‣ Successfully validated ${results.length} schema file(s) using ${scope}:\n` +
        indentString(lines.join("\n"), 4),
    );
  }

  private async readOneSchema(): Promise<Schema.SchemaFileDataContext> {
    let target: { itemType: Schema.SchemaItemType; collection?: string };
    try {
      target = Schema.parseSchemaCommandTarget(
        this.props.args.itemType,
        this.props.flags.collection,
      );
    } catch (error) {
      return this.error((error as Error).message);
    }

    const schemasDirCtx = await this.getSchemasDirContext();
    const schemaFileCtx = await Schema.schemaFileContext(
      schemasDirCtx.abspath,
      target.itemType,
      target.collection,
    );

    const [schema, readErrors] = await Schema.readSchemaFile(schemaFileCtx);
    if (readErrors.length > 0) {
      this.error(formatErrors(readErrors, { prependBy: "\n\n" }));
    }

    return { ...schemaFileCtx, content: schema! };
  }

  private async readAllSchemas(): Promise<Schema.SchemaFileDataContext[]> {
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

    return schemas;
  }

  private async validateAll(
    schemas: Schema.SchemaFileDataContext[],
  ): Promise<[SchemaValidationResult[], SourceError[]]> {
    const results: SchemaValidationResult[] = [];
    const errors: SourceError[] = [];

    // Validate one at a time so the output order matches the file order, and
    // an auth error isn't repeated once per file.
    for (const schema of schemas) {
      // eslint-disable-next-line no-await-in-loop
      const resp = await this.apiV1.validateSchema(
        this.props,
        schema.itemType,
        Schema.prepareSchemaForPush(
          schema.content,
          schema.itemType,
          schema.collection,
        ),
        schema.collection,
      );

      if (isSuccessResp(resp) && resp.data.valid) {
        results.push({
          item_type: schema.itemType,
          collection: schema.collection ?? null,
          path: schema.abspath,
          required_permissions: resp.data.required_permissions ?? [],
        });
        continue;
      }

      const error = new SourceError(
        formatErrorRespMessage(resp),
        schema.abspath,
        "ApiError",
      );

      // A 401/403 applies to every file, so stop instead of repeating it.
      if (resp.status === 401 || resp.status === 403) {
        return [results, [error]];
      }

      errors.push(error);
    }

    return [results, errors];
  }

  private async getSchemasDirContext() {
    return this.props.flags["schemas-dir"]
      ? this.props.flags["schemas-dir"]
      : Schema.resolveSchemasDir(this.projectConfig, this.runContext.cwd);
  }
}
