import * as path from "node:path";

import { expect } from "chai";
import * as fs from "fs-extra";

import * as CustomFlags from "@/lib/helpers/flag";

const COMMANDS_DIR = path.resolve("src/commands");

const commandFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return commandFiles(entryPath);
    return entry.name.endsWith(".ts") ? [entryPath] : [];
  });

describe("lib/helpers/flag", () => {
  describe("shouldReadBranchFile", () => {
    it("is true when neither --environment nor --branch is set", () => {
      expect(CustomFlags.shouldReadBranchFile({ force: true })).to.equal(true);
    });

    it("is false when either or both are set", () => {
      const environment = "production";
      const branch = "my-branch";

      for (const flags of [
        { environment },
        { branch },
        { environment, branch },
        // For example, `--environment "$KNOCK_ENV"` with the variable unset.
        { environment: "" },
      ]) {
        expect(CustomFlags.shouldReadBranchFile(flags)).to.equal(false);
      }
    });
  });

  describe("commands that default --environment from .knockbranch", () => {
    it("also default --branch from it", () => {
      const readers: string[] = [];
      const offenders: string[] = [];

      for (const file of commandFiles(COMMANDS_DIR)) {
        // eslint-disable-next-line unicorn/prefer-module
        const flags = require(file).default?.flags ?? {};
        if (typeof flags.environment?.default !== "function") continue;

        const name = path.relative(COMMANDS_DIR, file);
        readers.push(name);
        if (flags.branch !== CustomFlags.branch) offenders.push(name);
      }

      expect(readers).to.include(path.join("commit", "index.ts"));
      expect(
        offenders,
        "Set `environment: { ...CustomFlags.environment, default: undefined }` on these",
      ).to.eql([]);
    });
  });
});
