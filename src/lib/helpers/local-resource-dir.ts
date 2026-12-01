import * as path from "node:path";

import * as fs from "fs-extra";

type LocalResourceDirInput = {
  knockDir: string | undefined;
  subdir: string;
  key: string;
  jsonFile: string;
};

/*
 * Returns the absolute path to a pulled resource at <knock dir>/<subdir>/<key>,
 * when that directory holds the resource's json file. Commands that archive a
 * resource use this to find a local copy that a later `knock push` would
 * otherwise create again.
 */
export const findLocalResourceDir = async ({
  knockDir,
  subdir,
  key,
  jsonFile,
}: LocalResourceDirInput): Promise<string | undefined> => {
  if (!knockDir) return undefined;

  const dirPath = path.resolve(process.cwd(), knockDir, subdir, key);
  const jsonPath = path.join(dirPath, jsonFile);

  return (await fs.pathExists(jsonPath)) ? dirPath : undefined;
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
