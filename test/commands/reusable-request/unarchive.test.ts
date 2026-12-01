import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

describe("commands/reusable-request/unarchive", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["reusable-request unarchive", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["reusable-request unarchive", "fetch-user"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a key", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveReusableRequest", (stub) =>
        stub.resolves(
          factory.resp({ data: { reusable_request: { key: "fetch-user" } } }),
        ),
      )
      .stdout()
      .command([
        "reusable-request unarchive",
        "fetch-user",
        "--environment",
        "development",
      ])
      .it("calls apiV1 unarchiveReusableRequest", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.unarchiveReusableRequest as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.reusableRequestKey === "fetch-user" &&
              flags.environment === "development",
          ),
        );
        expect(ctx.stdout).to.contain("Successfully unarchived");
      });
  });

  describe("given --json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveReusableRequest", (stub) =>
        stub.resolves(
          factory.resp({ data: { reusable_request: { key: "fetch-user" } } }),
        ),
      )
      .stdout()
      .command([
        "reusable-request unarchive",
        "fetch-user",
        "--environment",
        "development",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          reusable_request: { key: "fetch-user" },
        });
      });
  });

  describe("given a branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveReusableRequest", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stdout()
      .command([
        "reusable-request unarchive",
        "fetch-user",
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
      ])
      .catch(/can't run from the `my-feature-branch-123` branch/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.unarchiveReusableRequest as sinon.SinonStub,
        );
      });
  });

  describe("given the request fails", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "unarchiveReusableRequest", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            data: { message: "The resource you requested does not exist" },
          }),
        ),
      )
      .stdout()
      .command([
        "reusable-request unarchive",
        "fetch-user",
        "--environment",
        "development",
      ])
      .catch("The resource you requested does not exist")
      .it("throws an error");
  });
});
