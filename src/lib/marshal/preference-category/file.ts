import * as path from "node:path";

import type { PreferenceCategory } from "@knocklabs/mgmt/resources/preference-categories";
import * as fs from "fs-extra";

import { formatErrors, SourceError } from "@/lib/helpers/error";
import { DOUBLE_SPACES, readJson } from "@/lib/helpers/json";

/*
 * Preference categories are a project-level catalog, not tied to an
 * environment. A category has no fields beyond its name, so they live in a
 * single file, by default in the knock directory's config directory, as an
 * array of names.
 */
export const PREFERENCE_CATEGORIES_JSON = "preference_categories.json";

export type PreferenceCategoriesFile = string[];

export const preferenceCategoriesJsonPath = (dirPath: string): string =>
  path.resolve(dirPath, PREFERENCE_CATEGORIES_JSON);

// Archived categories are left out, so a push doesn't create them again.
export const activeCategoryNames = (
  categories: PreferenceCategory[],
): PreferenceCategoriesFile =>
  categories.filter((c) => !c.archived_at).map((c) => c.name);

export const writePreferenceCategoriesFile = async (
  dirPath: string,
  names: PreferenceCategoriesFile,
): Promise<void> => {
  await fs.outputJson(preferenceCategoriesJsonPath(dirPath), names, {
    spaces: DOUBLE_SPACES,
  });
};

/*
 * Reads and checks preference_categories.json in the given directory. Returns
 * undefined when there is no file, and a source error when it can't be pushed
 * as it is.
 */
export const readPreferenceCategoriesFile = async (
  dirPath: string,
): Promise<[PreferenceCategoriesFile | undefined, SourceError[]]> => {
  const filePath = preferenceCategoriesJsonPath(dirPath);
  if (!(await fs.pathExists(filePath))) return [undefined, []];

  const [json, readErrors] = await readJson(filePath);
  if (readErrors.length > 0) {
    return [undefined, [new SourceError(formatErrors(readErrors), filePath)]];
  }

  const valid =
    Array.isArray(json) &&
    json.every((name) => typeof name === "string" && name.trim() !== "");

  return valid
    ? [json as PreferenceCategoriesFile, []]
    : [
        undefined,
        [
          new SourceError(
            "must be an array of preference category names",
            filePath,
          ),
        ],
      ];
};
