import path from "node:path";

import findUp from "find-up";
import * as fs from "fs-extra";

/**
 * The name of the file used to store the current branch.
 * This file is stored as plain text and contains one of:
 * 1. The slug of the current branch followed by a newline, for a branch off of
 *    the account's default environment
 * 2. The slug of the current branch, then the slug of the environment it was
 *    created from, each followed by a newline
 * 3. An empty string if no branch is currently active
 */
export const BRANCH_FILE_NAME = ".knockbranch";

/**
 * A comment written to the `.gitignore` file when it's updated.
 */
const GITIGNORE_COMMENT = "# Knock CLI config files\n";

/**
 * The branch stored in the branch file. The environment is the branch's parent,
 * and is omitted when that is the account's default environment.
 */
export type BranchFileScope = { branch: string; environment?: string };

const SLUG_PATTERN = /^[\w-]+$/;

export const readBranchFile = async (): Promise<
  BranchFileScope | undefined
> => {
  const branchFilePath = await findUp(BRANCH_FILE_NAME);

  return branchFilePath ? parseBranchFile(branchFilePath) : undefined;
};

export const parseBranchFile = async (
  branchFilePath: string,
): Promise<BranchFileScope | undefined> => {
  const input = (await fs.readFile(branchFilePath, "utf-8")).trim();
  if (!input) return undefined;

  const lines = input.split(/\r?\n/);

  if (lines.length > 2 || !lines.every((line) => SLUG_PATTERN.test(line))) {
    throw new Error(
      `${branchFilePath} is not a valid ${BRANCH_FILE_NAME} file. Run \`knock branch switch\` to switch to a branch, or \`knock branch exit\` to stop using one.`,
    );
  }

  const [branch, environment] = lines;
  return environment ? { branch, environment } : { branch };
};

export const clearBranchFile = async (
  branchFilePath: string,
): Promise<void> => {
  // The empty string indicates that no branch is currently active
  await fs.writeFile(branchFilePath, "");
};

export const writeBranchFile = async (
  branchFilePath: string,
  { branch, environment }: BranchFileScope,
): Promise<void> => {
  const lines = environment ? [branch, environment] : [branch];
  await fs.writeFile(branchFilePath, lines.map((line) => `${line}\n`).join(""));
};

/**
 * Finds the "project root" directory, a best guess at the top-level directory
 * for the current project. We always look for an ancestor directory containing
 * a `.gitignore` file. If no `.gitignore` file is found, we return the current
 * directory.
 *
 * @returns the path to the project root directory
 */
export const findProjectRoot = async (): Promise<string> => {
  const currDir = process.cwd();

  const gitIgnoreFilePath = await findUp(
    async (directory) => {
      const filePath = path.join(directory, ".gitignore");
      const gitIgnoreFileExists = await fs.exists(filePath);

      if (gitIgnoreFileExists) {
        return filePath;
      }

      // Stop search when we find a .git directory
      const gitDirExists = await fs.exists(path.join(directory, ".git"));

      if (gitDirExists) {
        return findUp.stop;
      }
    },
    { cwd: currDir },
  );

  return gitIgnoreFilePath ? path.dirname(gitIgnoreFilePath) : currDir;
};

export const appendBranchFileToGitIgnore = async (
  gitIgnoreFilePath: string,
  addLeadingNewline = true,
): Promise<void> => {
  const appendedContent =
    (addLeadingNewline ? "\n" : "") +
    GITIGNORE_COMMENT +
    BRANCH_FILE_NAME +
    "\n";

  await fs.appendFile(gitIgnoreFilePath, appendedContent);
};
