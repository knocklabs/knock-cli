import * as path from "node:path";

import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import enquirer from "enquirer";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { terminal } from "@/lib/helpers/ux";

const currCwd = process.cwd();

describe("commands/guide/archive", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["guide archive", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["guide archive", "welcome-banner"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a key", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
      ])
      .it("calls apiV1 archiveGuide", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.archiveGuide as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.guideKey === "welcome-banner" &&
              flags.environment === "development",
          ),
        );
        expect(ctx.stdout).to.contain("across all environments");
      });
  });

  describe("given --json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({ result: "success" });
      });
  });

  describe("given a branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stdout()
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
        "--force",
      ])
      .catch(/can't run from the `my-feature-branch-123` branch/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.archiveGuide as sinon.SinonStub,
        );
      });
  });

  describe("given --json without --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stdout()
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--json",
      ])
      .it("does not make the request", (ctx) => {
        const parsed = JSON.parse(ctx.stdout);
        expect(parsed.error.oclif.exit).to.equal(2);
        sinon.assert.notCalled(
          KnockApiV1.prototype.archiveGuide as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
      ])
      .catch(/Archive cancelled/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.archiveGuide as sinon.SinonStub,
        );
      });
  });

  describe("given the request fails", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            data: { message: "The resource you requested does not exist" },
          }),
        ),
      )
      .stdout()
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
      ])
      .catch("The resource you requested does not exist")
      .it("throws an error");
  });

  describe("given a local guide directory", () => {
    beforeEach(() => {
      fs.removeSync(sandboxDir);
      fs.ensureDirSync(sandboxDir);
      process.chdir(sandboxDir);
    });

    afterEach(() => {
      process.chdir(currCwd);
      fs.removeSync(sandboxDir);
    });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "guides",
          "welcome-banner",
        );
        fs.ensureDirSync(dirPath);
        fs.writeJsonSync(path.resolve(dirPath, "guide.json"), {
          name: "welcome-banner",
        });
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
        });
      })
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
      ])
      .it("removes the local directory after archiving", (ctx) => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "guides",
          "welcome-banner",
        );
        expect(fs.pathExistsSync(dirPath)).to.equal(false);
        expect(ctx.stdout).to.include("Removed local directory");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "guides",
          "welcome-banner",
        );
        fs.ensureDirSync(dirPath);
        fs.writeJsonSync(path.resolve(dirPath, "guide.json"), {
          name: "welcome-banner",
        });
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
        });
        fs.ensureDirSync(path.resolve(sandboxDir, "src"));
        process.chdir(path.resolve(sandboxDir, "src"));
      })
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
      ])
      .it(
        "removes the local directory when run from a subdirectory of the project",
        (ctx) => {
          const dirPath = path.resolve(
            sandboxDir,
            "knock",
            "guides",
            "welcome-banner",
          );
          expect(fs.pathExistsSync(dirPath)).to.equal(false);
          expect(ctx.stdout).to.include("Removed local directory");
        },
      );

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(sandboxDir, "custom", "welcome-banner");
        fs.ensureDirSync(dirPath);
        fs.writeJsonSync(path.resolve(dirPath, "guide.json"), {
          name: "welcome-banner",
        });
      })
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
        "--guides-dir",
        "custom",
      ])
      .it(
        "removes the local directory in the --guides-dir directory",
        (ctx) => {
          const dirPath = path.resolve(sandboxDir, "custom", "welcome-banner");
          expect(fs.pathExistsSync(dirPath)).to.equal(false);
          expect(ctx.stdout).to.include("Removed local directory");
        },
      );

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "guides",
          "welcome-banner",
        );
        fs.ensureDirSync(dirPath);
        fs.writeJsonSync(path.resolve(dirPath, "guide.json"), {
          name: "welcome-banner",
        });
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
        });
      })
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
        "--json",
      ])
      .it("returns the removed local directory with --json", (ctx) => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "guides",
          "welcome-banner",
        );
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          result: "success",
          local_dir_removed: dirPath,
        });
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "guides",
          "welcome-banner",
        );
        fs.ensureDirSync(dirPath);
        fs.writeFileSync(path.resolve(dirPath, "notes.txt"), "keep me");
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
        });
      })
      .command([
        "guide archive",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
      ])
      .it("keeps a directory that has no guide.json", (ctx) => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "guides",
          "welcome-banner",
        );
        expect(fs.pathExistsSync(dirPath)).to.equal(true);
        expect(ctx.stdout).to.not.include("Removed local directory");
      });
  });
});
