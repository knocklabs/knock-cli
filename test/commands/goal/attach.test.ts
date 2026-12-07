import KnockMgmt from "@knocklabs/mgmt";
import { expect, test } from "@oclif/test";
import enquirer from "enquirer";
import * as sinon from "sinon";

import KnockApiV1 from "@/lib/api-v1";

const attachment = {
  goal_key: "trial-conversion",
  resource_type: "workflow",
  resource_key: "onboarding",
  attribution_window_days: 7,
};

describe("commands/goal/attach", () => {
  describe("given a --workflow flag with --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDefaultEnvironmentSlug", (stub) =>
        stub.resolves("development"),
      )
      .stub(KnockMgmt.Goals.Attachments.prototype, "update", (stub) =>
        stub.resolves({ attachment }),
      )
      .stdout()
      .command([
        "goal attach",
        "trial-conversion",
        "--workflow",
        "onboarding",
        "--force",
      ])
      .it("attaches the goal to the workflow", (ctx) => {
        sinon.assert.calledWith(
          KnockMgmt.Goals.Attachments.prototype.update as sinon.SinonStub,
          "onboarding",
          sinon.match({
            goal_key: "trial-conversion",
            resource_type: "workflow",
            attachment: { attribution_window_days: undefined },
            environment: undefined,
          }),
        );
        expect(ctx.stdout).to.contain(
          "Successfully attached goal `trial-conversion` to workflow `onboarding` in the `development` environment.",
        );
      });
  });

  describe("given a --guide flag, an attribution window, and an environment", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDefaultEnvironmentSlug", (stub) =>
        stub.resolves("development"),
      )
      .stub(KnockMgmt.Goals.Attachments.prototype, "update", (stub) =>
        stub.resolves({ attachment }),
      )
      .stdout()
      .command([
        "goal attach",
        "trial-conversion",
        "--guide",
        "welcome-banner",
        "--attribution-window-days",
        "14",
        "--environment",
        "staging",
        "--force",
      ])
      .it("sends the window and names the given environment", (ctx) => {
        sinon.assert.calledWith(
          KnockMgmt.Goals.Attachments.prototype.update as sinon.SinonStub,
          "welcome-banner",
          sinon.match({
            goal_key: "trial-conversion",
            resource_type: "guide",
            attachment: { attribution_window_days: 14 },
            environment: "staging",
          }),
        );
        expect(ctx.stdout).to.contain(
          "to guide `welcome-banner` in the `staging` environment.",
        );
        sinon.assert.notCalled(
          KnockApiV1.prototype.getDefaultEnvironmentSlug as sinon.SinonStub,
        );
      });
  });

  describe("given both --workflow and --guide flags", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockMgmt.Goals.Attachments.prototype, "update", (stub) =>
        stub.resolves({ attachment }),
      )
      .command([
        "goal attach",
        "trial-conversion",
        "--workflow",
        "onboarding",
        "--guide",
        "welcome-banner",
        "--force",
      ])
      .exit(2)
      .it("exits without attaching", () => {
        sinon.assert.notCalled(
          KnockMgmt.Goals.Attachments.prototype.update as sinon.SinonStub,
        );
      });
  });

  describe("given --json without --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockMgmt.Goals.Attachments.prototype, "update", (stub) =>
        stub.resolves({ attachment }),
      )
      .stdout()
      .command([
        "goal attach",
        "trial-conversion",
        "--workflow",
        "onboarding",
        "--json",
      ])
      .it("errors without attaching", (ctx) => {
        expect(JSON.parse(ctx.stdout).error.message).to.equal(
          "Pass --force to attach a goal when using --json.",
        );
        sinon.assert.notCalled(
          KnockMgmt.Goals.Attachments.prototype.update as sinon.SinonStub,
        );
      });
  });

  describe("given --json with --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDefaultEnvironmentSlug", (stub) =>
        stub.resolves("development"),
      )
      .stub(KnockMgmt.Goals.Attachments.prototype, "update", (stub) =>
        stub.resolves({ attachment }),
      )
      .stdout()
      .command([
        "goal attach",
        "trial-conversion",
        "--workflow",
        "onboarding",
        "--json",
        "--force",
      ])
      .it("prints the attachment as JSON", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.eql(attachment);
      });
  });

  describe("given the confirmation prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDefaultEnvironmentSlug", (stub) =>
        stub.resolves("development"),
      )
      .stub(KnockMgmt.Goals.Attachments.prototype, "update", (stub) =>
        stub.resolves({ attachment }),
      )
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command(["goal attach", "trial-conversion", "--workflow", "onboarding"])
      .it("names the target in the prompt and does not attach", (ctx) => {
        expect(ctx.stdout).to.contain("Attach cancelled");
        sinon.assert.calledWith(
          enquirer.prototype.prompt as sinon.SinonStub,
          sinon.match({
            message: sinon.match(
              "Attach goal `trial-conversion` to workflow `onboarding` in the `development` environment?",
            ),
          }),
        );
        sinon.assert.notCalled(
          KnockMgmt.Goals.Attachments.prototype.update as sinon.SinonStub,
        );
      });
  });
});
