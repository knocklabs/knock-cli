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

class FailsWithoutMessage extends BaseCommand<typeof FailsWithoutMessage> {
  protected requiresAuth = false;

  async run(): Promise<void> {
    ux.action.start("Loading");
    this.error("");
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
  describe("given an error", () => {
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
      .it(
        "prints the error in --json mode when the spinner is running",
        async (ctx) => {
          await FailsWhileLoading.run(["--json"], config);

          expect(JSON.parse(ctx.stdout).error.message).to.equal("Nope");
          expect(process.exitCode).to.equal(1);
        },
      );

    fancy
      .stdout()
      .it("fails in --json mode when the command quits early", async () => {
        await QuitsEarly.run(["--json"], config);

        expect(process.exitCode).to.equal(1);
      });

    fancy
      .stderr()
      .it("stops the spinner when the error has no message", async () => {
        const error = await FailsWithoutMessage.run([], config).catch(
          (error_) => error_,
        );

        expect(error).to.be.an("error");

        expect(ux.action.running).to.equal(false);
      });

    fancy
      .env({ KNOCK_SERVICE_TOKEN: "secret-token" })
      .stdout()
      .it(
        "leaves the token out of a parse error in --json mode",
        async (ctx) => {
          await QuitsEarly.run(["--json", "--bogus"], config);

          const { error } = JSON.parse(ctx.stdout);
          expect(error.message).to.contain("Nonexistent flag: --bogus");
          expect(error.oclif.exit).to.equal(2);
          expect(ctx.stdout).to.not.contain("secret-token");
        },
      );
  });
});
