import { Config, ux } from "@oclif/core";
import { expect } from "chai";
import { fancy } from "fancy-test";

import BaseCommand from "@/lib/base-command";

class FailsWhileLoading extends BaseCommand<typeof FailsWhileLoading> {
  static enableJsonFlag = true;
  protected requiresAuth = false;

  async run(): Promise<void> {
    ux.action.start("Loading");
    this.error("Nope");
  }
}

class QuitsEarly extends BaseCommand<typeof QuitsEarly> {
  static enableJsonFlag = true;
  protected requiresAuth = false;

  async run(): Promise<void> {
    this.exit(0);
  }
}

describe("lib/base-command", () => {
  describe("given --json and an error", () => {
    let config: Config;
    let exitCode: typeof process.exitCode;

    before(async () => {
      config = await Config.load(process.cwd());
    });

    beforeEach(() => {
      exitCode = process.exitCode;
      process.exitCode = undefined;
    });

    afterEach(() => {
      ux.action.stop();
      process.exitCode = exitCode;
    });

    fancy
      .stdout()
      .stderr()
      .it("prints the error when the spinner is running", async (ctx) => {
        await FailsWhileLoading.run(["--json"], config);

        expect(JSON.parse(ctx.stdout).error.message).to.equal("Nope");
        expect(process.exitCode).to.equal(1);
      });

    fancy.stdout().it("fails when the command quits early", async () => {
      await QuitsEarly.run(["--json"], config);

      expect(process.exitCode).to.equal(1);
    });
  });
});
