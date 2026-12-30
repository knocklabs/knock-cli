import { Config } from "@oclif/core";
import enquirer from "enquirer";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { terminal } from "@/lib/helpers/ux";

import { expect, test } from "../../support/oclif-test";

const draftResp = () =>
  factory.resp({
    data: { broadcast: { key: "spring-sale", status: "draft" } },
  });

describe("commands/broadcast/cancel", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["broadcast cancel", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["broadcast cancel", "spring-sale"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a key and --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "cancelBroadcast", (stub) =>
        stub.resolves(draftResp()),
      )
      .stdout()
      .command([
        "broadcast cancel",
        "spring-sale",
        "--environment",
        "development",
        "--force",
      ])
      .it("calls apiV1 cancelBroadcast and prints a follow-up", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.cancelBroadcast as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.broadcastKey === "spring-sale" &&
              flags.environment === "development",
          ),
        );
        expect(ctx.stdout).to.contain(
          "Successfully cancelled the scheduled send of broadcast `spring-sale` in `development` environment",
        );
        expect(ctx.stdout).to.contain(
          "knock broadcast send spring-sale --environment development --send-at <ISO 8601 datetime>` to schedule it again",
        );
      });
  });

  describe("given a branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "cancelBroadcast", (stub) =>
        stub.resolves(draftResp()),
      )
      .stdout()
      .command([
        "broadcast cancel",
        "spring-sale",
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
        "--force",
      ])
      .it("passes the branch and keeps it in the follow-up", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.cancelBroadcast as sinon.SinonStub,
          sinon.match(({ flags }) => flags.branch === "my-feature-branch-123"),
        );
        expect(ctx.stdout).to.contain("`my-feature-branch-123` branch");
        expect(ctx.stdout).to.contain(
          "--environment development --branch my-feature-branch-123 --send-at",
        );
      });
  });

  describe("given --json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "cancelBroadcast", (stub) =>
        stub.resolves(draftResp()),
      )
      .stdout()
      .command([
        "broadcast cancel",
        "spring-sale",
        "--environment",
        "development",
        "--force",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          broadcast: { key: "spring-sale", status: "draft" },
        });
      });
  });

  describe("given --json without --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "cancelBroadcast", (stub) =>
        stub.resolves(draftResp()),
      )
      .stdout()
      .command([
        "broadcast cancel",
        "spring-sale",
        "--environment",
        "development",
        "--json",
      ])
      .it("does not make the request", (ctx) => {
        const parsed = JSON.parse(ctx.stdout);
        expect(parsed.error.oclif.exit).to.equal(2);
        sinon.assert.notCalled(
          KnockApiV1.prototype.cancelBroadcast as sinon.SinonStub,
        );
      });
  });

  describe("given no interactive terminal and no --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "cancelBroadcast", (stub) =>
        stub.resolves(draftResp()),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(false))
      .stdout()
      .command([
        "broadcast cancel",
        "spring-sale",
        "--environment",
        "development",
      ])
      .catch(/not an interactive terminal\. Pass --force/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.cancelBroadcast as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is accepted", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "cancelBroadcast", (stub) =>
        stub.resolves(draftResp()),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: true }),
      )
      .stdout()
      .command([
        "broadcast cancel",
        "spring-sale",
        "--environment",
        "development",
      ])
      .it("names the broadcast and scope and makes the request", () => {
        const [{ message }] = (enquirer.prototype.prompt as sinon.SinonStub)
          .firstCall.args;
        expect(message).to.contain(
          "Cancel the scheduled send of broadcast `spring-sale` in `development` environment?",
        );
        sinon.assert.calledOnce(
          KnockApiV1.prototype.cancelBroadcast as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "cancelBroadcast", (stub) =>
        stub.resolves(draftResp()),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command([
        "broadcast cancel",
        "spring-sale",
        "--environment",
        "development",
      ])
      .catch(/Cancel aborted/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.cancelBroadcast as sinon.SinonStub,
        );
      });
  });

  describe("given the broadcast is not scheduled", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "cancelBroadcast", (stub) =>
        stub.resolves(
          factory.resp({
            status: 422,
            data: {
              message: "One or more parameters supplied were invalid",
              errors: ["Broadcast is not scheduled."],
            },
          }),
        ),
      )
      .stdout()
      .command([
        "broadcast cancel",
        "spring-sale",
        "--environment",
        "development",
        "--force",
      ])
      .catch(/Broadcast is not scheduled\./)
      .it("shows the API's reason");
  });
});
