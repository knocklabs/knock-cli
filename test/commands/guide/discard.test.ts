import { Config } from "@oclif/core";
import enquirer from "enquirer";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { terminal } from "@/lib/helpers/ux";

import { expect, test } from "../../support/oclif-test";

describe("commands/guide/discard", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["guide discard", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["guide discard", "welcome-banner"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a key and a branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardGuide", (stub) =>
        stub.resolves(
          factory.resp({ data: { guide: { key: "welcome-banner" } } }),
        ),
      )
      .stdout()
      .command([
        "guide discard",
        "welcome-banner",
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
        "--force",
      ])
      .it("calls apiV1 discardGuide", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.discardGuide as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.guideKey === "welcome-banner" &&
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
      .stub(KnockApiV1.prototype, "discardGuide", (stub) =>
        stub.resolves(
          factory.resp({ data: { guide: { key: "welcome-banner" } } }),
        ),
      )
      .stdout()
      .command([
        "guide discard",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          guide: { key: "welcome-banner" },
        });
      });
  });

  describe("given --json without --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardGuide", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stdout()
      .command([
        "guide discard",
        "welcome-banner",
        "--environment",
        "development",
        "--json",
      ])
      .it("does not make the request", (ctx) => {
        const parsed = JSON.parse(ctx.stdout);
        expect(parsed.error.oclif.exit).to.equal(2);
        sinon.assert.notCalled(
          KnockApiV1.prototype.discardGuide as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardGuide", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command([
        "guide discard",
        "welcome-banner",
        "--environment",
        "development",
      ])
      .catch(/Discard cancelled/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.discardGuide as sinon.SinonStub,
        );
      });
  });

  describe("given the request fails", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardGuide", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            data: { message: "The resource you requested does not exist" },
          }),
        ),
      )
      .stdout()
      .command([
        "guide discard",
        "welcome-banner",
        "--environment",
        "development",
        "--force",
      ])
      .catch("The resource you requested does not exist")
      .it("throws an error");
  });
});
