import * as path from "node:path";

import * as fs from "fs-extra";

import { formatErrors, SourceError } from "@/lib/helpers/error";
import { DOUBLE_SPACES, readJson } from "@/lib/helpers/json";
import { AnyObj } from "@/lib/helpers/object.isomorphic";

import { validateGuideGroupContent } from "./helpers";
import { GuideGroupData } from "./types";

/*
 * Guide groups live in a single file in the guides directory, as an object
 * keyed by guide group key. Each environment has one group, `default`.
 */
export const GUIDE_GROUPS_JSON = "groups.json";

export type GuideGroupsFile = Record<string, AnyObj>;

export const guideGroupsJsonPath = (guidesDirPath: string): string =>
  path.resolve(guidesDirPath, GUIDE_GROUPS_JSON);

/*
 * Builds the groups.json content from remote guide groups. Only the writable
 * fields are kept, so the file round-trips through push without noise.
 */
export const buildGuideGroupsFile = (
  remoteGuideGroups: GuideGroupData[],
): GuideGroupsFile =>
  Object.fromEntries(
    remoteGuideGroups.map(
      ({ key, display_interval, preview_url, display_sequence }) => [
        key,
        { display_interval, preview_url, display_sequence },
      ],
    ),
  );

/*
 * Writes groups.json into the guides directory. With no groups (a project
 * without an in-app guide channel), any stale file is removed.
 */
export const writeGuideGroupsFile = async (
  guidesDirPath: string,
  remoteGuideGroups: GuideGroupData[],
): Promise<void> => {
  const filePath = guideGroupsJsonPath(guidesDirPath);

  if (remoteGuideGroups.length === 0) {
    await fs.remove(filePath);
    return;
  }

  await fs.outputJson(filePath, buildGuideGroupsFile(remoteGuideGroups), {
    spaces: DOUBLE_SPACES,
  });
};

/*
 * Reads and checks groups.json in the guides directory. Returns undefined when
 * there is no file, and a source error when it can't be pushed as it is.
 */
export const readGuideGroupsFile = async (
  guidesDirPath: string,
): Promise<[GuideGroupsFile | undefined, SourceError[]]> => {
  const filePath = guideGroupsJsonPath(guidesDirPath);
  if (!(await fs.pathExists(filePath))) return [undefined, []];

  const [json, readErrors] = await readJson(filePath);
  if (readErrors.length > 0) {
    return [undefined, [new SourceError(formatErrors(readErrors), filePath)]];
  }

  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return [
      undefined,
      [
        new SourceError(
          "must be an object keyed by guide group key, such as `default`",
          filePath,
        ),
      ],
    ];
  }

  const errors = Object.entries(json).flatMap(([key, content]) => {
    const contentErrors =
      content && typeof content === "object" && !Array.isArray(content)
        ? validateGuideGroupContent(content as AnyObj)
        : ["must be an object"];

    return contentErrors.map((error) => `\`${key}\`: ${error}`);
  });

  return errors.length > 0
    ? [undefined, [new SourceError(errors.join("\n"), filePath)]]
    : [json as GuideGroupsFile, []];
};
