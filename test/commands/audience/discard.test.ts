import { Config } from "@oclif/core";
import enquirer from "enquirer";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { terminal } from "@/lib/helpers/ux";

import { expect, test } from "../../support/oclif-test";

describe("commands/audience/discard", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["audience discard", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["audience discard", "vip-users"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a key", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardAudience", (stub) =>
        stub.resolves(
          factory.resp({ data: { audience: { key: "vip-users" } } }),
        ),
      )
      .stdout()
      .command([
        "audience discard",
        "vip-users",
        "--environment",
        "development",
        "--force",
      ])
      .it("calls apiV1 discardAudience", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.discardAudience as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.audienceKey === "vip-users" &&
              flags.environment === "development",
          ),
        );
        expect(ctx.stdout).to.contain("`development` environment");
      });
  });

  describe("given --json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardAudience", (stub) =>
        stub.resolves(
          factory.resp({ data: { audience: { key: "vip-users" } } }),
        ),
      )
      .stdout()
      .command([
        "audience discard",
        "vip-users",
        "--environment",
        "development",
        "--force",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          audience: { key: "vip-users" },
        });
      });
  });

  describe("given a branch flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command([
        "audience discard",
        "vip-users",
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
        "--force",
      ])
      .catch(/Nonexistent flag: --branch/)
      .it("refuses to run since audiences are not branched");
  });

  describe("given --json without --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardAudience", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stdout()
      .command([
        "audience discard",
        "vip-users",
        "--environment",
        "development",
        "--json",
      ])
      .it("does not make the request", (ctx) => {
        const parsed = JSON.parse(ctx.stdout);
        expect(parsed.error.oclif.exit).to.equal(2);
        sinon.assert.notCalled(
          KnockApiV1.prototype.discardAudience as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardAudience", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command([
        "audience discard",
        "vip-users",
        "--environment",
        "development",
      ])
      .catch(/Discard cancelled/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.discardAudience as sinon.SinonStub,
        );
      });
  });

  describe("given the request fails", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "discardAudience", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            data: { message: "The resource you requested does not exist" },
          }),
        ),
      )
      .stdout()
      .command([
        "audience discard",
        "vip-users",
        "--environment",
        "development",
        "--force",
      ])
      .catch("The resource you requested does not exist")
      .it("throws an error");
  });
});
