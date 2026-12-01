import * as path from "node:path";

import * as fs from "fs-extra";

import { DirContext } from "@/lib/helpers/fs";
import {
  findProjectConfig,
  ProjectConfig,
  resolveResourceDir,
} from "@/lib/helpers/project-config";
import { ResourceType } from "@/lib/run-context/types";

type LocalResourceDirInput = {
  projectConfig: ProjectConfig | undefined;
  resourceType: Exclude<ResourceType, "reusable_step">;
  key: string;
  jsonFile: string;
  // An explicit resources directory, e.g. from a `--workflows-dir` flag.
  resourcesDir?: DirContext;
};

/*
 * Returns the absolute path to a pulled copy of a resource, if there is one.
 * Commands that archive a resource use this to find the local copy that a
 * later `knock push` would otherwise create again.
 *
 * It looks in the places `knock pull` writes to, in this order:
 * 1. <resourcesDir>/<key>, when a resources directory is given.
 * 2. <knock dir>/<resource dir>/<key>, with knockDir resolved against the
 *    directory that holds knock.json.
 * 3. The same, with knockDir resolved against the cwd, which is how pull and
 *    push resolve it. Without a knock.json, this is <cwd>/<key>.
 *
 * A directory only counts when it holds the resource's json file, and a
 * directory that contains the cwd is never returned, so the command never
 * removes the directory it runs in.
 */
export const findLocalResourceDir = async ({
  projectConfig,
  resourceType,
  key,
  jsonFile,
  resourcesDir,
}: LocalResourceDirInput): Promise<string | undefined> => {
  const candidates: string[] = [];

  if (resourcesDir) {
    candidates.push(path.resolve(resourcesDir.abspath, key));
  }

  const configPath = projectConfig ? await findProjectConfig() : undefined;
  if (projectConfig && configPath) {
    const dirCtx = await resolveResourceDir(
      projectConfig,
      resourceType,
      path.dirname(configPath),
    );
    candidates.push(path.resolve(dirCtx.abspath, key));
  }

  const cwdDirCtx = await resolveResourceDir(projectConfig, resourceType);
  candidates.push(path.resolve(cwdDirCtx.abspath, key));

  const cwd = path.resolve(process.cwd());

  for (const dirPath of new Set(candidates)) {
    const containsCwd = cwd === dirPath || cwd.startsWith(dirPath + path.sep);
    if (containsCwd) continue;

    // eslint-disable-next-line no-await-in-loop
    if (await fs.pathExists(path.join(dirPath, jsonFile))) return dirPath;
  }

  return undefined;
};

export type RemoveLocalResourceDirResult =
  | { removed: true }
  | { removed: false; error?: Error };

export const removeLocalResourceDir = async (
  dirPath: string | undefined,
): Promise<RemoveLocalResourceDirResult> => {
  if (!dirPath) return { removed: false };

  try {
    await fs.remove(dirPath);
    return { removed: true };
  } catch (error) {
    return { removed: false, error: error as Error };
  }
};
