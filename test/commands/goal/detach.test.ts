import KnockMgmt from "@knocklabs/mgmt";
import { expect, test } from "@oclif/test";
import enquirer from "enquirer";
import * as sinon from "sinon";

import KnockApiV1 from "@/lib/api-v1";

describe("commands/goal/detach", () => {
  describe("given a --broadcast flag with --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDefaultEnvironmentSlug", (stub) =>
        stub.resolves("development"),
      )
      .stub(KnockMgmt.Goals.Attachments.prototype, "delete", (stub) =>
        stub.resolves({ result: "success" }),
      )
      .stdout()
      .command([
        "goal detach",
        "trial-conversion",
        "--broadcast",
        "spring-sale",
        "--force",
      ])
      .it("detaches the goal from the broadcast", (ctx) => {
        sinon.assert.calledWith(
          KnockMgmt.Goals.Attachments.prototype.delete as sinon.SinonStub,
          "spring-sale",
          sinon.match({
            goal_key: "trial-conversion",
            resource_type: "broadcast",
            environment: undefined,
          }),
        );
        expect(ctx.stdout).to.contain(
          "Successfully detached goal `trial-conversion` from broadcast `spring-sale` in the `development` environment.",
        );
      });
  });

  describe("given --json without --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockMgmt.Goals.Attachments.prototype, "delete", (stub) =>
        stub.resolves({ result: "success" }),
      )
      .stdout()
      .command([
        "goal detach",
        "trial-conversion",
        "--workflow",
        "onboarding",
        "--json",
      ])
      .it("errors without detaching", (ctx) => {
        expect(JSON.parse(ctx.stdout).error.message).to.equal(
          "Pass --force to detach a goal when using --json.",
        );
        sinon.assert.notCalled(
          KnockMgmt.Goals.Attachments.prototype.delete as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDefaultEnvironmentSlug", (stub) =>
        stub.resolves("development"),
      )
      .stub(KnockMgmt.Goals.Attachments.prototype, "delete", (stub) =>
        stub.resolves({ result: "success" }),
      )
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command(["goal detach", "trial-conversion", "--workflow", "onboarding"])
      .it("does not detach", (ctx) => {
        expect(ctx.stdout).to.contain("Detach cancelled");
        sinon.assert.notCalled(
          KnockMgmt.Goals.Attachments.prototype.delete as sinon.SinonStub,
        );
      });
  });
});
