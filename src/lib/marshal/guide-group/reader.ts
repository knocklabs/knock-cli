import path from "node:path";

import { ux } from "@oclif/core";
import * as fs from "fs-extra";

import { formatErrors, SourceError } from "@/lib/helpers/error";
import { ParseJsonResult, readJson } from "@/lib/helpers/json";
import { AnyObj, omitDeep } from "@/lib/helpers/object.isomorphic";
import { GuideGroupDirContext } from "@/lib/run-context";

import {
  GuideGroupCommandTarget,
  isGuideGroupDir,
  lsGuideGroupJson,
} from "./helpers";
import { GUIDE_GROUP_JSON } from "./processor.isomorphic";

export type GuideGroupDirData = GuideGroupDirContext & {
  content: AnyObj;
};

const readGuideGroupDirs = async (
  guideGroupDirCtxs: GuideGroupDirContext[],
): Promise<[GuideGroupDirData[], SourceError[]]> => {
  const guideGroups: GuideGroupDirData[] = [];
  const errors: SourceError[] = [];

  for (const guideGroupDirCtx of guideGroupDirCtxs) {
    // eslint-disable-next-line no-await-in-loop
    const [guideGroup, readErrors] = await readGuideGroupDir(guideGroupDirCtx);

    if (readErrors.length > 0) {
      const guideGroupJsonPath = path.resolve(
        guideGroupDirCtx.abspath,
        GUIDE_GROUP_JSON,
      );

      const e = new SourceError(formatErrors(readErrors), guideGroupJsonPath);
      errors.push(e);
      continue;
    }

    guideGroups.push({ ...guideGroupDirCtx, content: guideGroup! });
  }

  return [guideGroups, errors];
};

export const readGuideGroupDir = async (
  guideGroupDirCtx: GuideGroupDirContext,
): Promise<ParseJsonResult> => {
  const { abspath } = guideGroupDirCtx;

  const dirExists = await fs.pathExists(abspath);
  if (!dirExists) throw new Error(`${abspath} does not exist`);

  const guideGroupJsonPath = await lsGuideGroupJson(abspath);
  if (!guideGroupJsonPath)
    throw new Error(`${abspath} is not a guide group directory`);

  const result = await readJson(guideGroupJsonPath);
  if (!result[0]) return result;

  let [guideGroupJson] = result;

  guideGroupJson = omitDeep(guideGroupJson, ["__readonly"]);

  return [guideGroupJson, []];
};

export const readAllForCommandTarget = async (
  target: GuideGroupCommandTarget,
): Promise<[GuideGroupDirData[], SourceError[]]> => {
  const { type: targetType, context: targetCtx } = target;

  if (!targetCtx.exists) {
    const subject =
      targetType === "guideGroupDir"
        ? "a guide group directory at"
        : "guide group directories in";

    return ux.error(`Cannot locate ${subject} \`${targetCtx.abspath}\``);
  }

  switch (targetType) {
    case "guideGroupDir": {
      return readGuideGroupDirs([targetCtx]);
    }

    case "guideGroupsIndexDir": {
      const dirents = await fs.readdir(targetCtx.abspath, {
        withFileTypes: true,
      });

      const promises = dirents.map(async (dirent) => {
        const abspath = path.resolve(targetCtx.abspath, dirent.name);
        const guideGroupDirCtx: GuideGroupDirContext = {
          type: "guide_group",
          key: dirent.name,
          abspath,
          exists: await isGuideGroupDir(abspath),
        };
        return guideGroupDirCtx;
      });

      const guideGroupDirCtxs = (await Promise.all(promises)).filter(
        (guideGroupDirCtx) => guideGroupDirCtx.exists,
      );
      return readGuideGroupDirs(guideGroupDirCtxs);
    }

    default:
      throw new Error(`Invalid guide group command target: ${target}`);
  }
};
