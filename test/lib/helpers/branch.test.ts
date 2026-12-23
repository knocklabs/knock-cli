import path from "node:path";

import { expect } from "chai";
import * as fs from "fs-extra";

import {
  appendBranchFileToGitIgnore,
  BRANCH_FILE_NAME,
  clearBranchFile,
  findProjectRoot,
  parseBranchFile,
  readBranchFile,
  writeBranchFile,
} from "@/lib/helpers/branch";
import { sandboxDir } from "@/lib/helpers/const";

const currCwd = process.cwd();
const branchFilePath = path.resolve(sandboxDir, BRANCH_FILE_NAME);

const parse = async (content: string) => {
  fs.writeFileSync(branchFilePath, content);
  return parseBranchFile(branchFilePath);
};

describe("lib/helpers/branch", () => {
  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
    process.chdir(sandboxDir);
  });

  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  describe("readBranchFile", () => {
    it("reads a branch file in the current directory containing only a branch slug", async () => {
      fs.writeFileSync(branchFilePath, "my-feature-branch-123\n");

      expect(await readBranchFile()).to.eql({
        branch: "my-feature-branch-123",
      });
    });

    it("reads a branch file in the current directory containing branch and parent environment slugs", async () => {
      fs.writeFileSync(branchFilePath, "my-feature-branch-123\nproduction\n");

      expect(await readBranchFile()).to.eql({
        branch: "my-feature-branch-123",
        environment: "production",
      });
    });

    it("reads a branch file in an ancestor directory", async () => {
      fs.writeFileSync(branchFilePath, "prod-branch\nproduction\n");
      const descendantDir = path.resolve(sandboxDir, "a", "b");
      fs.ensureDirSync(descendantDir);
      process.chdir(descendantDir);

      expect(await readBranchFile()).to.eql({
        branch: "prod-branch",
        environment: "production",
      });
    });

    it("returns undefined when empty branch file is found", async () => {
      fs.writeFileSync(branchFilePath, "");
      const branchFileScope = await readBranchFile();
      expect(branchFileScope).to.equal(undefined);
    });

    it("returns undefined when branch file is not found", async () => {
      const branchFileScope = await readBranchFile();
      expect(branchFileScope).to.equal(undefined);
    });

    it("throws an error when branch file is malformed", async () => {
      fs.writeFileSync(branchFilePath, "not a slug\n");

      let message = "";
      try {
        await readBranchFile();
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.contain(
        `${branchFilePath} is not a valid ${BRANCH_FILE_NAME} file`,
      );
    });
  });

  describe("parseBranchFile", () => {
    it("reads one line as a branch with no environment", async () => {
      const expected = { branch: "my-feature-branch-123" };

      expect(await parse("my-feature-branch-123\n")).to.eql(expected);
      expect(await parse("my-feature-branch-123")).to.eql(expected);
    });

    it("reads two lines as a branch and its environment", async () => {
      const expected = { branch: "prod-branch", environment: "production" };

      expect(await parse("prod-branch\nproduction\n")).to.eql(expected);
      expect(await parse("prod-branch\nproduction")).to.eql(expected);
      expect(await parse("prod-branch\r\nproduction\r\n")).to.eql(expected);
    });

    it("returns undefined for an empty or whitespace-only file", async () => {
      expect(await parse("")).to.equal(undefined);
      expect(await parse("   \t\n")).to.equal(undefined);
    });

    for (const [description, content] of [
      ["a line that isn't a slug", "not a slug\n"],
      ["an environment that isn't a slug", "prod-branch\nnot a slug\n"],
      ["a blank line between the two", "prod-branch\n\nproduction\n"],
      ["more than two lines", "prod-branch\nproduction\nextra\n"],
    ]) {
      it(`throws an error that names the file, given ${description}`, async () => {
        let message = "";
        try {
          await parse(content);
        } catch (error) {
          message = (error as Error).message;
        }

        expect(message).to.contain(branchFilePath);
        expect(message).to.contain("knock branch switch");
        expect(message).to.contain("knock branch exit");
      });
    }
  });

  describe("clearBranchFile", () => {
    it("writes the empty string to the given file", async () => {
      await fs.writeFile(branchFilePath, "my-feature-branch-123\n");
      await clearBranchFile(branchFilePath);
      const content = fs.readFileSync(branchFilePath, "utf-8");
      expect(content).to.equal("");
    });
  });

  describe("writeBranchFile", () => {
    it("writes only the branch when there is no environment", async () => {
      await writeBranchFile(branchFilePath, {
        branch: "my-feature-branch-123",
        environment: undefined,
      });

      expect(fs.readFileSync(branchFilePath, "utf-8")).to.equal(
        "my-feature-branch-123\n",
      );
    });

    it("writes both branch and environment when environment is set", async () => {
      await writeBranchFile(branchFilePath, {
        branch: "my-feature-branch-123",
        environment: "production",
      });

      expect(fs.readFileSync(branchFilePath, "utf-8")).to.equal(
        "my-feature-branch-123\nproduction\n",
      );
    });

    it("writes the branch, then the environment, over existing content", async () => {
      fs.writeFileSync(branchFilePath, "lorem-ipsum-dolor-sit\n");

      await writeBranchFile(branchFilePath, {
        branch: "prod-branch",
        environment: "production",
      });

      expect(fs.readFileSync(branchFilePath, "utf-8")).to.equal(
        "prod-branch\nproduction\n",
      );
    });
  });

  describe("findProjectRoot", () => {
    it("returns the current directory when no .gitignore file is found", async () => {
      const projectRoot = await findProjectRoot();
      expect(projectRoot).to.equal(sandboxDir);
    });

    it("returns the current directory when a .gitignore file exists in the current directory", async () => {
      fs.ensureDirSync(path.resolve(sandboxDir, ".git"));
      fs.ensureFileSync(path.resolve(sandboxDir, ".gitignore"));

      const projectRoot = await findProjectRoot();

      expect(projectRoot).to.equal(sandboxDir);
    });

    it("returns an ancestor directory when a .gitignore file is found in an ancestor directory", async () => {
      fs.ensureDirSync(path.resolve(sandboxDir, ".git"));
      fs.ensureFileSync(path.resolve(sandboxDir, ".gitignore"));

      // Navigate to a descendant directory
      const currDir = path.resolve(sandboxDir, "a", "b");
      fs.ensureDirSync(currDir);
      process.chdir(currDir);

      const projectRoot = await findProjectRoot();
      expect(projectRoot).to.equal(sandboxDir);
    });

    it("stops searching when a .git directory is found", async () => {
      // Create a .gitignore file higher up than the .git directory
      fs.ensureDirSync(path.resolve(sandboxDir, "lorem", ".git"));
      fs.ensureFileSync(path.resolve(sandboxDir, ".gitignore"));

      // Navigate to a descendant directory
      const currDir = path.resolve(sandboxDir, "lorem", "ipsum");
      fs.ensureDirSync(currDir);
      process.chdir(currDir);

      // .gitignore is not found; we should return the current directory
      const projectRoot = await findProjectRoot();
      expect(projectRoot).to.not.equal(sandboxDir);
      expect(projectRoot).to.equal(currDir);
    });
  });

  describe("appendBranchFileToGitIgnore", () => {
    it("appends the branch file to a new .gitignore file", async () => {
      const gitIgnoreFilePath = path.resolve(sandboxDir, ".gitignore");

      await appendBranchFileToGitIgnore(gitIgnoreFilePath);

      const content = fs.readFileSync(gitIgnoreFilePath, "utf-8");
      expect(content).to.equal(
        `\n# Knock CLI config files\n${BRANCH_FILE_NAME}\n`,
      );
    });

    it("appends the branch file to an existing .gitignore file", async () => {
      const gitIgnoreFilePath = path.resolve(sandboxDir, ".gitignore");
      await fs.writeFile(gitIgnoreFilePath, "foo\n");

      await appendBranchFileToGitIgnore(gitIgnoreFilePath);

      const content = fs.readFileSync(gitIgnoreFilePath, "utf-8");
      expect(content).to.equal(
        `foo\n\n# Knock CLI config files\n${BRANCH_FILE_NAME}\n`,
      );
    });

    it("appends the branch file without leading newline when addLeadingNewline is false", async () => {
      const gitIgnoreFilePath = path.resolve(sandboxDir, ".gitignore");
      await fs.writeFile(gitIgnoreFilePath, "foo\n");

      await appendBranchFileToGitIgnore(gitIgnoreFilePath, false);

      const content = fs.readFileSync(gitIgnoreFilePath, "utf-8");
      expect(content).to.equal(
        `foo\n# Knock CLI config files\n${BRANCH_FILE_NAME}\n`,
      );
    });
  });
});
