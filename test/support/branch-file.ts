import * as os from "node:os";
import * as path from "node:path";

import { Config } from "@oclif/core";
import * as fs from "fs-extra";

import { BRANCH_FILE_NAME } from "@/lib/helpers/branch";

/*
 * Runs each test in the enclosing describe from a new directory that holds a
 * .knockbranch file with the given content. The directory must be new each
 * time, as the CLI reads the file only once per directory.
 */
export const useBranchFile = (content: string): void => {
  const originalCwd = process.cwd();
  let dir: string;

  // Load the CLI before changing cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(originalCwd);
  });

  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(fs.realpathSync(os.tmpdir()), "knock-"));
    fs.writeFileSync(path.join(dir, BRANCH_FILE_NAME), content);
    process.chdir(dir);
  });

  afterEach(() => {
    process.chdir(originalCwd);
    fs.removeSync(dir);
  });
};
