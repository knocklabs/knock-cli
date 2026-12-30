import { Config } from "@oclif/core";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect, test } from "../../support/oclif-test";

describe("commands/broadcast/unarchive", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["broadcast unarchive", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["broadcast unarchive", "spring-sale"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a key and a branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveBroadcast", (stub) =>
        stub.resolves(
          factory.resp({ data: { broadcast: { key: "spring-sale" } } }),
        ),
      )
      .stdout()
      .command([
        "broadcast unarchive",
        "spring-sale",
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
      ])
      .it("calls apiV1 unarchiveBroadcast", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.unarchiveBroadcast as sinon.SinonStub,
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
      .stub(KnockApiV1.prototype, "unarchiveBroadcast", (stub) =>
        stub.resolves(
          factory.resp({ data: { broadcast: { key: "spring-sale" } } }),
        ),
      )
      .stdout()
      .command([
        "broadcast unarchive",
        "spring-sale",
        "--environment",
        "development",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          broadcast: { key: "spring-sale" },
        });
      });
  });

  describe("given the request fails", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveBroadcast", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            data: { message: "The resource you requested does not exist" },
          }),
        ),
      )
      .stdout()
      .command([
        "broadcast unarchive",
        "spring-sale",
        "--environment",
        "development",
      ])
      .catch("The resource you requested does not exist")
      .it("throws an error");
  });
});
