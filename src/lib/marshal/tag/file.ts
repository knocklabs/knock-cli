import * as path from "node:path";

import type { Tag } from "@knocklabs/mgmt/resources/tags";
import * as fs from "fs-extra";

import { formatErrors, SourceError } from "@/lib/helpers/error";
import { DOUBLE_SPACES, readJson } from "@/lib/helpers/json";

/*
 * Tags are a project-level catalog, not tied to an environment. They live in a
 * single file, by default in the knock directory's config directory, as an
 * object keyed by tag name, since a tag name may not be a valid file name.
 */
export const TAGS_JSON = "tags.json";

export type TagContent = {
  description?: string | null;
  color?: string | null;
};

export type TagsFile = Record<string, TagContent>;

export const tagsJsonPath = (tagsDirPath: string): string =>
  path.resolve(tagsDirPath, TAGS_JSON);

/*
 * Only the writable fields are kept, so the file round-trips through push
 * without noise from timestamps.
 */
export const toTagContent = ({ description, color }: Tag): TagContent => ({
  description: description ?? null,
  color: color ?? null,
});

export const buildTagsFile = (tags: Tag[]): TagsFile =>
  Object.fromEntries(tags.map((tag) => [tag.name, toTagContent(tag)]));

export const writeTagsFile = async (
  tagsDirPath: string,
  tagsFile: TagsFile,
): Promise<void> => {
  await fs.outputJson(tagsJsonPath(tagsDirPath), tagsFile, {
    spaces: DOUBLE_SPACES,
  });
};

const validateTagContent = (content: unknown): string[] => {
  if (!content || typeof content !== "object" || Array.isArray(content)) {
    return ["must be an object"];
  }

  const unknownFields = Object.keys(content)
    .filter((field) => field !== "description" && field !== "color")
    .map((field) => `unknown field "${field}"`);

  const typeErrors = (["description", "color"] as const).flatMap((field) => {
    const value = (content as Record<string, unknown>)[field];
    return value === undefined || value === null || typeof value === "string"
      ? []
      : [`"${field}" must be a string or null`];
  });

  return [...unknownFields, ...typeErrors];
};

/*
 * Reads and checks tags.json in the given directory. Returns undefined when
 * there is no file, and a source error when it can't be pushed as it is.
 */
export const readTagsFile = async (
  tagsDirPath: string,
): Promise<[TagsFile | undefined, SourceError[]]> => {
  const filePath = tagsJsonPath(tagsDirPath);
  if (!(await fs.pathExists(filePath))) return [undefined, []];

  const [json, readErrors] = await readJson(filePath);
  if (readErrors.length > 0) {
    return [undefined, [new SourceError(formatErrors(readErrors), filePath)]];
  }

  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return [
      undefined,
      [new SourceError("must be an object keyed by tag name", filePath)],
    ];
  }

  const errors = Object.entries(json).flatMap(([name, content]) =>
    [
      ...(name.trim() === "" ? ["tag name must not be blank"] : []),
      ...validateTagContent(content),
    ].map((error) => `\`${name}\`: ${error}`),
  );

  return errors.length > 0
    ? [undefined, [new SourceError(errors.join("\n"), filePath)]]
    : [json as TagsFile, []];
};
