import * as path from "node:path";

import * as fs from "fs-extra";
import { uniqueId } from "lodash";

import { sandboxDir } from "@/lib/helpers/const";
import { DirContext } from "@/lib/helpers/fs";
import { DOUBLE_SPACES } from "@/lib/helpers/json";
import { GuideGroupDirContext } from "@/lib/run-context";

import { isGuideGroupDir } from "./helpers";
import {
  buildGuideGroupDirBundle,
  GuideGroupDirBundle,
} from "./processor.isomorphic";
import { GuideGroupData } from "./types";

export const writeGuideGroupDirFromData = async (
  guideGroupDirCtx: GuideGroupDirContext,
  remoteGuideGroup: GuideGroupData,
): Promise<void> => {
  const bundle = buildGuideGroupDirBundle(remoteGuideGroup);

  return writeGuideGroupDirFromBundle(guideGroupDirCtx, bundle);
};

const writeGuideGroupDirFromBundle = async (
  guideGroupDirCtx: GuideGroupDirContext,
  guideGroupDirBundle: GuideGroupDirBundle,
): Promise<void> => {
  const backupDirPath = path.resolve(sandboxDir, uniqueId("backup"));
  let backedUp = false;

  try {
    if (guideGroupDirCtx.exists) {
      await fs.copy(guideGroupDirCtx.abspath, backupDirPath);
      backedUp = true;
      await fs.emptyDir(guideGroupDirCtx.abspath);
    }

    const promises = Object.entries(guideGroupDirBundle).map(
      ([relpath, fileContent]) =>
        fs.outputJson(
          path.resolve(guideGroupDirCtx.abspath, relpath),
          fileContent,
          { spaces: DOUBLE_SPACES },
        ),
    );
    await Promise.all(promises);
  } catch (error) {
    if (guideGroupDirCtx.exists && backedUp) {
      await fs.emptyDir(guideGroupDirCtx.abspath);
      await fs.copy(backupDirPath, guideGroupDirCtx.abspath);
    } else if (!guideGroupDirCtx.exists) {
      await fs.remove(guideGroupDirCtx.abspath);
    }

    throw error;
  } finally {
    await fs.remove(backupDirPath);
  }
};

const pruneGuideGroupsIndexDir = async (
  indexDirCtx: DirContext,
  remoteGuideGroups: GuideGroupData[],
): Promise<void> => {
  const guideGroupsByKey = Object.fromEntries(
    remoteGuideGroups.map((g) => [g.key.toLowerCase(), g]),
  );

  const dirents = await fs.readdir(indexDirCtx.abspath, {
    withFileTypes: true,
  });

  const promises = dirents.map(async (dirent) => {
    const direntPath = path.resolve(indexDirCtx.abspath, dirent.name);
    const direntKey = dirent.name.toLowerCase();

    if ((await isGuideGroupDir(direntPath)) && guideGroupsByKey[direntKey]) {
      return;
    }

    await fs.remove(direntPath);
  });

  await Promise.all(promises);
};

export const writeGuideGroupsIndexDir = async (
  indexDirCtx: DirContext,
  remoteGuideGroups: GuideGroupData[],
): Promise<void> => {
  const backupDirPath = path.resolve(sandboxDir, uniqueId("backup"));
  let backedUp = false;

  try {
    if (indexDirCtx.exists) {
      await fs.copy(indexDirCtx.abspath, backupDirPath);
      backedUp = true;
      await pruneGuideGroupsIndexDir(indexDirCtx, remoteGuideGroups);
    }

    const writeGuideGroupDirPromises = remoteGuideGroups.map(
      async (guideGroup) => {
        const guideGroupDirPath = path.resolve(
          indexDirCtx.abspath,
          guideGroup.key,
        );

        const guideGroupDirCtx: GuideGroupDirContext = {
          type: "guide_group",
          key: guideGroup.key,
          abspath: guideGroupDirPath,
          exists: indexDirCtx.exists
            ? await isGuideGroupDir(guideGroupDirPath)
            : false,
        };

        return writeGuideGroupDirFromData(guideGroupDirCtx, guideGroup);
      },
    );

    await Promise.all(writeGuideGroupDirPromises);
  } catch (error) {
    if (indexDirCtx.exists && backedUp) {
      await fs.emptyDir(indexDirCtx.abspath);
      await fs.copy(backupDirPath, indexDirCtx.abspath);
    } else if (!indexDirCtx.exists) {
      await fs.remove(indexDirCtx.abspath);
    }

    throw error;
  } finally {
    await fs.remove(backupDirPath);
  }
};

export { pruneGuideGroupsIndexDir, writeGuideGroupDirFromBundle };
