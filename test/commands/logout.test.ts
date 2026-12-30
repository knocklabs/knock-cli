import * as sinon from "sinon";

import { UserConfigStore } from "@/lib/user-config";

import { expect, test } from "../support/oclif-test";

describe("commands/logout", () => {
  test
    .stdout()
    .stub(UserConfigStore.prototype, "set", (stub) => stub.resolves())
    .command(["logout"])
    .it("logs out the user", (ctx) => {
      sinon.assert.calledWith(UserConfigStore.prototype.set as any, {
        userSession: undefined,
        serviceToken: undefined,
      });

      expect(ctx.stdout).to.contain(
        "Successfully logged out of Knock. See you around.",
      );
      expect(ctx.stdout).not.to.contain("Removed the service token");
    });

  describe("given a service token saved by signup", () => {
    test
      .stdout()
      .stub(UserConfigStore.prototype, "get", (stub) =>
        stub.returns({ serviceToken: "saved-token" }),
      )
      .stub(UserConfigStore.prototype, "set", (stub) => stub.resolves())
      .command(["logout"])
      .it("removes it", (ctx) => {
        sinon.assert.calledWith(UserConfigStore.prototype.set as any, {
          userSession: undefined,
          serviceToken: undefined,
        });

        expect(ctx.stdout).to.contain(
          "Removed the service token saved in your Knock config.",
        );
        expect(ctx.stdout).to.contain("Successfully logged out of Knock.");
      });
  });

  describe("given a service token flag", () => {
    test
      .stdout()
      .stub(UserConfigStore.prototype, "set", (stub) => stub.resolves())
      .command(["logout", "--service-token", "flag-token"])
      .it("leaves the config alone", (ctx) => {
        sinon.assert.notCalled(UserConfigStore.prototype.set as any);
        expect(ctx.stdout).to.contain(
          "Service token provided, skipping logout.",
        );
      });
  });
});
