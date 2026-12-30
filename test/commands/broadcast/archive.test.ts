import * as path from "node:path";

import { Config } from "@oclif/core";
import enquirer from "enquirer";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { terminal } from "@/lib/helpers/ux";

import { expect, test } from "../../support/oclif-test";

const currCwd = process.cwd();

describe("commands/broadcast/archive", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["broadcast archive", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["broadcast archive", "spring-sale"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a key and a branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
        "--force",
      ])
      .it("calls apiV1 archiveBroadcast", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.archiveBroadcast as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.broadcastKey === "spring-sale" &&
              flags.environment === "development" &&
              flags.branch === "my-feature-branch-123",
          ),
        );
        expect(ctx.stdout).to.contain("`my-feature-branch-123` branch");
      });
  });

  describe("given --json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
        "--force",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({ result: "success" });
      });
  });

  describe("given --json without --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stdout()
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
        "--json",
      ])
      .it("does not make the request", (ctx) => {
        const parsed = JSON.parse(ctx.stdout);
        expect(parsed.error.oclif.exit).to.equal(2);
        sinon.assert.notCalled(
          KnockApiV1.prototype.archiveBroadcast as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
      ])
      .catch(/Archive cancelled/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.archiveBroadcast as sinon.SinonStub,
        );
      });
  });

  describe("given the request fails", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            data: { message: "The resource you requested does not exist" },
          }),
        ),
      )
      .stdout()
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
        "--force",
      ])
      .catch("The resource you requested does not exist")
      .it("throws an error");
  });

  describe("given a local broadcast directory", () => {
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
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "broadcasts",
          "spring-sale",
        );
        fs.ensureDirSync(dirPath);
        fs.writeJsonSync(path.resolve(dirPath, "broadcast.json"), {
          name: "spring-sale",
        });
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
        });
      })
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
        "--force",
      ])
      .it("removes the local directory after archiving", (ctx) => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "broadcasts",
          "spring-sale",
        );
        expect(fs.pathExistsSync(dirPath)).to.equal(false);
        expect(ctx.stdout).to.include("Removed local directory");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "broadcasts",
          "spring-sale",
        );
        fs.ensureDirSync(dirPath);
        fs.writeJsonSync(path.resolve(dirPath, "broadcast.json"), {
          name: "spring-sale",
        });
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
        });
        fs.ensureDirSync(path.resolve(sandboxDir, "src"));
        process.chdir(path.resolve(sandboxDir, "src"));
      })
      .command([
        "broadcast archive",
        "spring-sale",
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
            "broadcasts",
            "spring-sale",
          );
          expect(fs.pathExistsSync(dirPath)).to.equal(false);
          expect(ctx.stdout).to.include("Removed local directory");
        },
      );

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(sandboxDir, "custom", "spring-sale");
        fs.ensureDirSync(dirPath);
        fs.writeJsonSync(path.resolve(dirPath, "broadcast.json"), {
          name: "spring-sale",
        });
      })
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
        "--force",
        "--broadcasts-dir",
        "custom",
      ])
      .it(
        "removes the local directory in the --broadcasts-dir directory",
        (ctx) => {
          const dirPath = path.resolve(sandboxDir, "custom", "spring-sale");
          expect(fs.pathExistsSync(dirPath)).to.equal(false);
          expect(ctx.stdout).to.include("Removed local directory");
        },
      );

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "broadcasts",
          "spring-sale",
        );
        fs.ensureDirSync(dirPath);
        fs.writeJsonSync(path.resolve(dirPath, "broadcast.json"), {
          name: "spring-sale",
        });
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
        });
      })
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
        "--force",
        "--json",
      ])
      .it("returns the removed local directory with --json", (ctx) => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "broadcasts",
          "spring-sale",
        );
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          result: "success",
          local_dir_removed: dirPath,
        });
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "archiveBroadcast", (stub) =>
        stub.resolves(factory.resp({ data: { result: "success" } })),
      )
      .stdout()
      .do(() => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "broadcasts",
          "spring-sale",
        );
        fs.ensureDirSync(dirPath);
        fs.writeFileSync(path.resolve(dirPath, "notes.txt"), "keep me");
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
        });
      })
      .command([
        "broadcast archive",
        "spring-sale",
        "--environment",
        "development",
        "--force",
      ])
      .it("keeps a directory that has no broadcast.json", (ctx) => {
        const dirPath = path.resolve(
          sandboxDir,
          "knock",
          "broadcasts",
          "spring-sale",
        );
        expect(fs.pathExistsSync(dirPath)).to.equal(true);
        expect(ctx.stdout).to.not.include("Removed local directory");
      });
  });
});
