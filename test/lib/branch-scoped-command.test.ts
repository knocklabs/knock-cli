import * as path from "node:path";

import { Command, Config, Flags } from "@oclif/core";
import { expect } from "chai";
import * as fs from "fs-extra";

import { useBranchFile } from "@/../test/support";
import BaseCommand from "@/lib/base-command";
import BranchScopedCommand from "@/lib/branch-scoped-command";
import * as CustomFlags from "@/lib/helpers/flag";

type Scope = {
  environment?: string;
  branch?: string;
  force?: boolean;
  branchFromFile: boolean;
};

class ScopedCommand extends BranchScopedCommand<typeof ScopedCommand> {
  static flags = {
    force: Flags.boolean(),
  };

  protected requiresAuth = false;

  async run(): Promise<Scope> {
    const { environment, branch, force } = this.props.flags;

    return {
      environment,
      branch,
      force,
      branchFromFile: Boolean(this.parseMetadata.flags.branch?.setFromDefault),
    };
  }
}

// A command with --environment but no --branch.
class EnvironmentOnlyCommand extends BaseCommand<
  typeof EnvironmentOnlyCommand
> {
  static flags = {
    environment: CustomFlags.environment,
  };

  protected requiresAuth = false;

  async run(): Promise<string | undefined> {
    return this.props.flags.environment;
  }
}

const COMMANDS_DIR = path.resolve("src/commands");

const commandFiles = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return commandFiles(entryPath);
    return entry.name.endsWith(".ts") ? [entryPath] : [];
  });

describe("lib/branch-scoped-command", () => {
  let config: Config;

  // Load the CLI before useBranchFile changes cwd.
  before(async () => {
    config = await Config.load(process.cwd());
  });

  const run = (argv: string[] = []): Promise<Scope> =>
    ScopedCommand.run(argv, config);

  describe("given a .knockbranch file with a branch", () => {
    useBranchFile("dev-branch\n");

    it("defaults --branch to it", async () => {
      expect(await run()).to.eql({
        environment: undefined,
        branch: "dev-branch",
        force: undefined,
        branchFromFile: true,
      });
    });

    it("keeps the command's own flags", async () => {
      expect(await run(["--force"])).to.include({
        branch: "dev-branch",
        force: true,
      });
    });

    it("uses a typed --branch instead", async () => {
      expect(await run(["--branch", "other-branch"])).to.include({
        branch: "other-branch",
        branchFromFile: false,
      });
    });

    it("still defaults --branch given --environment", async () => {
      expect(await run(["--environment", "staging"])).to.include({
        environment: "staging",
        branch: "dev-branch",
        branchFromFile: true,
      });
    });

    it("doesn't default --environment from it", async () => {
      expect(await EnvironmentOnlyCommand.run([], config)).to.equal(undefined);
    });
  });

  describe("given an empty .knockbranch file", () => {
    useBranchFile("");

    it("leaves --branch unset", async () => {
      expect(await run()).to.include({ branch: undefined });
    });
  });

  describe("given a .knockbranch file without a valid slug", () => {
    useBranchFile("not a slug\n");

    it("leaves --branch unset", async () => {
      expect(await run()).to.include({ branch: undefined });
    });
  });

  // A command that declares --branch itself loses this default, because a
  // command's own flags replace its base flags.
  describe("every command with an optional --environment and --branch", () => {
    it("extends BranchScopedCommand and keeps its --branch default", () => {
      const scoped: string[] = [];
      const offenders: string[] = [];

      for (const file of commandFiles(COMMANDS_DIR)) {
        // eslint-disable-next-line unicorn/prefer-module
        const ctor: typeof Command | undefined = require(file).default;
        if (!ctor) continue;

        const flags = { ...ctor.baseFlags, ...ctor.flags } as Record<
          string,
          any
        >;
        const { environment, branch } = flags;
        // The 'parse' check leaves out flags such as the ones that the
        // variable commands reject, which aren't CustomFlags.branch.
        const isBranchFlag = branch?.parse === CustomFlags.branch.parse;
        if (!environment || environment.required || !isBranchFlag) continue;

        const name = path.relative(COMMANDS_DIR, file);
        scoped.push(name);

        if (
          !(ctor.prototype instanceof BranchScopedCommand) ||
          branch.default !== CustomFlags.branchFromFile
        ) {
          offenders.push(name);
        }
      }

      expect(scoped).to.include.members([
        path.join("commit", "index.ts"),
        path.join("mapi", "index.ts"),
      ]);
      expect(offenders).to.eql([]);
    });
  });
});
