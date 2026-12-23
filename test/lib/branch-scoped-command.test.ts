import * as path from "node:path";

import { Command, Config, Flags } from "@oclif/core";
import { expect } from "chai";
import * as fs from "fs-extra";

import { useBranchFile } from "@/../test/support";
import BranchScopedCommand, {
  shouldReadBranchFile,
} from "@/lib/branch-scoped-command";
import * as CustomFlags from "@/lib/helpers/flag";

type Scope = { environment?: string; branch?: string; fromFile: boolean[] };

class ScopedCommand extends BranchScopedCommand<typeof ScopedCommand> {
  static flags = {
    force: Flags.boolean(),
  };

  protected requiresAuth = false;

  async run(): Promise<Scope & { force?: boolean }> {
    const { environment, branch, force } = this.props.flags;
    const { flags } = this.parseMetadata;

    return {
      environment,
      branch,
      force,
      fromFile: [
        Boolean(flags.environment?.setFromDefault),
        Boolean(flags.branch?.setFromDefault),
      ],
    };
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

  const run = (argv: string[] = []) => ScopedCommand.run(argv, config);

  describe("shouldReadBranchFile", () => {
    it("is true when neither --environment nor --branch is set", () => {
      expect(shouldReadBranchFile({ force: true })).to.equal(true);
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
        expect(shouldReadBranchFile(flags)).to.equal(false);
      }
    });
  });

  describe("given a .knockbranch file with a branch and an environment", () => {
    useBranchFile("prod-branch\nproduction\n");

    it("uses both when neither flag is typed", async () => {
      expect(await run()).to.eql({
        environment: "production",
        branch: "prod-branch",
        force: undefined,
        fromFile: [true, true],
      });
    });

    it("keeps the command's own flags", async () => {
      expect(await run(["--force"])).to.include({
        environment: "production",
        branch: "prod-branch",
        force: true,
      });
    });

    it("ignores the file given --environment", async () => {
      expect(await run(["--environment", "development"])).to.deep.include({
        environment: "development",
        branch: undefined,
        fromFile: [false, true],
      });
    });

    it("ignores the file given --branch", async () => {
      expect(await run(["--branch", "dev-branch"])).to.deep.include({
        environment: undefined,
        branch: "dev-branch",
        fromFile: [true, false],
      });
    });

    it("ignores the file given both flags", async () => {
      expect(
        await run(["--environment", "staging", "--branch", "dev-branch"]),
      ).to.deep.include({
        environment: "staging",
        branch: "dev-branch",
        fromFile: [false, false],
      });
    });
  });

  describe("given a .knockbranch file with only a branch", () => {
    useBranchFile("dev-branch\n");

    it("uses the branch, and no environment", async () => {
      expect(await run()).to.include({
        environment: undefined,
        branch: "dev-branch",
      });
    });
  });

  describe("given an empty .knockbranch file", () => {
    useBranchFile("");

    it("uses neither", async () => {
      expect(await run()).to.include({
        environment: undefined,
        branch: undefined,
      });
    });
  });

  describe("given a malformed .knockbranch file", () => {
    useBranchFile("not a slug\n");

    it("throws an error rather than guess", async () => {
      let message = "";
      try {
        await run();
      } catch (error) {
        message = (error as Error).message;
      }

      expect(message).to.match(/is not a valid \.knockbranch file/);
    });

    it("isn't read when a flag is typed", async () => {
      expect(await run(["--environment", "development"])).to.include({
        environment: "development",
      });
    });
  });

  // A command that declares these flags itself would never read .knockbranch:
  // a BaseCommand because it has no defaults, and a BranchScopedCommand because
  // its own flags replace the base flags.
  describe("every command with an optional --environment and --branch", () => {
    it("extends BranchScopedCommand and keeps its defaults", () => {
      const { baseFlags } = BranchScopedCommand;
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

        if (
          !(ctor.prototype instanceof BranchScopedCommand) ||
          environment.default !== baseFlags.environment.default ||
          branch.default !== baseFlags.branch.default
        ) {
          offenders.push(path.relative(COMMANDS_DIR, file));
        }
      }

      expect(offenders).to.eql([]);
    });
  });
});
