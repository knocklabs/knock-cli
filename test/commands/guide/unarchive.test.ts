import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

describe("commands/guide/unarchive", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["guide unarchive", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["guide unarchive", "welcome-banner"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a key", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveGuide", (stub) =>
        stub.resolves(
          factory.resp({ data: { guide: { key: "welcome-banner" } } }),
        ),
      )
      .stdout()
      .command([
        "guide unarchive",
        "welcome-banner",
        "--environment",
        "development",
      ])
      .it("calls apiV1 unarchiveGuide", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.unarchiveGuide as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.guideKey === "welcome-banner" &&
              flags.environment === "development",
          ),
        );
        expect(ctx.stdout).to.contain("Successfully unarchived");
      });
  });

  describe("given --json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveGuide", (stub) =>
        stub.resolves(
          factory.resp({ data: { guide: { key: "welcome-banner" } } }),
        ),
      )
      .stdout()
      .command([
        "guide unarchive",
        "welcome-banner",
        "--environment",
        "development",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          guide: { key: "welcome-banner" },
        });
      });
  });

  describe("given a branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveGuide", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stdout()
      .command([
        "guide unarchive",
        "welcome-banner",
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
      ])
      .catch(/can't run from the `my-feature-branch-123` branch/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.unarchiveGuide as sinon.SinonStub,
        );
      });
  });

  describe("given the request fails", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveGuide", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            data: { message: "The resource you requested does not exist" },
          }),
        ),
      )
      .stdout()
      .command([
        "guide unarchive",
        "welcome-banner",
        "--environment",
        "development",
      ])
      .catch("The resource you requested does not exist")
      .it("throws an error");
  });
});
