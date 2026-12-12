import path from "node:path";

import * as fs from "fs-extra";

import { DirContext } from "@/lib/helpers/fs";
import { ProjectConfig } from "@/lib/helpers/project-config";

import {
  SCHEMA_ITEM_TYPES,
  SchemaData,
  SchemaFileContext,
  SchemaFileDataContext,
  SchemaItemType,
} from "./types";

export const SCHEMA_FILE_SCHEMA = "https://schemas.knock.app/cli/schema.json";

export const isSchemaItemType = (value: string): value is SchemaItemType =>
  SCHEMA_ITEM_TYPES.includes(value as SchemaItemType);

export const validateSchemaItemType = (value: string): SchemaItemType => {
  if (!isSchemaItemType(value)) {
    throw new Error(
      `Invalid item type \`${value}\`. Must be one of: ${SCHEMA_ITEM_TYPES.join(
        ", ",
      )}`,
    );
  }

  return value;
};

export const validateSchemaCollection = (collection: string): string => {
  if (
    !collection ||
    collection.includes("/") ||
    collection.includes("\\") ||
    collection === "." ||
    collection === ".."
  ) {
    throw new Error(`Invalid object collection \`${collection}\``);
  }

  return collection;
};

export const resolveSchemasDir = async (
  projectConfig: ProjectConfig | undefined,
  basePath: string,
): Promise<DirContext> => {
  const schemasDirPath = projectConfig
    ? path.resolve(
        path.isAbsolute(projectConfig.knockDir)
          ? projectConfig.knockDir
          : path.resolve(basePath, projectConfig.knockDir),
        "schemas",
      )
    : path.resolve(basePath, "schemas");

  const exists = await fs.pathExists(schemasDirPath);
  if (exists && !(await fs.lstat(schemasDirPath)).isDirectory()) {
    throw new Error(`${schemasDirPath} is not a directory`);
  }

  return { abspath: schemasDirPath, exists };
};

export const schemaFilePath = (
  schemasDirPath: string,
  itemType: SchemaItemType,
  collection?: string,
): string => {
  if (itemType === "object") {
    return path.resolve(
      schemasDirPath,
      "objects",
      `${validateSchemaCollection(collection ?? "")}.json`,
    );
  }

  return path.resolve(schemasDirPath, `${itemType}.json`);
};

export const schemaFileContext = async (
  schemasDirPath: string,
  itemType: SchemaItemType,
  collection?: string,
): Promise<SchemaFileContext> => {
  const abspath = schemaFilePath(schemasDirPath, itemType, collection);
  const exists = await fs.pathExists(abspath);

  if (exists && !(await fs.lstat(abspath)).isFile()) {
    throw new Error(`${abspath} is not a file`);
  }

  return { itemType, collection, abspath, exists };
};

export const schemaTargetFromData = (
  schema: SchemaData,
): { itemType: SchemaItemType; collection?: string } => {
  const itemType = validateSchemaItemType(schema.item_type);

  if (itemType === "object") {
    return {
      itemType,
      collection: validateSchemaCollection(schema.item_id ?? ""),
    };
  }

  return { itemType };
};

/*
 * Validates the itemType arg and --collection flag a schema command was given
 * for a single schema, and returns the parsed target. Throws an error with a
 * user-facing message when the combination is invalid.
 */
export const parseSchemaCommandTarget = (
  itemType: string | undefined,
  collection: string | undefined,
): { itemType: SchemaItemType; collection?: string } => {
  if (!itemType) {
    throw new Error("Missing 1 required arg:\nitemType");
  }

  const parsedItemType = validateSchemaItemType(itemType);

  if (parsedItemType === "object" && !collection) {
    throw new Error("Flag --collection is required when itemType is `object`");
  }

  if (parsedItemType !== "object" && collection) {
    throw new Error(
      "Flag --collection can only be provided for object schemas",
    );
  }

  if (parsedItemType === "object") {
    return {
      itemType: parsedItemType,
      collection: validateSchemaCollection(collection!),
    };
  }

  return { itemType: parsedItemType };
};

/*
 * Sets the item_type and item_id on a schema read from a local file from its
 * file path, which is what determines where the schema is pushed.
 */
export const prepareSchemaForPush = (
  schema: SchemaData,
  itemType: SchemaItemType,
  collection?: string,
): SchemaData => ({
  ...schema,
  item_type: itemType,
  item_id: itemType === "object" ? collection : null,
});

/*
 * Checks that a schema file's declared item_type (and item_id, for an object
 * schema) agree with its file path, which determines where it is pushed. A
 * file that disagrees is ambiguous, so error instead of silently
 * reinterpreting it.
 */
export const validateSchemaFileTarget = (
  schema: SchemaFileDataContext,
): SchemaFileDataContext => {
  const itemType = validateSchemaItemType(schema.content.item_type);

  if (itemType !== schema.itemType) {
    throw new Error(
      `Schema file declares item_type \`${itemType}\` but its file path implies \`${schema.itemType}\``,
    );
  }

  if (
    itemType === "object" &&
    schema.content.item_id &&
    schema.content.item_id !== schema.collection
  ) {
    throw new Error(
      `Schema file declares item_id \`${schema.content.item_id}\` but its file path implies \`${schema.collection}\``,
    );
  }

  return { ...schema, content: { ...schema.content, item_type: itemType } };
};
