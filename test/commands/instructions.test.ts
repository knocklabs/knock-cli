import type { Config } from "@oclif/core";
import sinon from "sinon";

import { factory } from "@/../test/support";
import { AGENT_INSTRUCTIONS } from "@/lib/agent-instructions";
import auth from "@/lib/auth";
import { UserConfigStore } from "@/lib/user-config";

import { expect, test } from "../support/oclif-test";

// The flags typed on a line, without their values.
const flagsIn = (text: string): string[] =>
  [...text.matchAll(/(?<=\s)--?([a-z][a-z-]*)/g)].map(([, name]) => name);

/*
 * The command that a line starts with. A command with subcommands, such as
 * `commit`, only matches alone or before a flag or a <placeholder>. Otherwise a
 * wrong subcommand, such as `commit lst`, would pass as `commit`.
 */
const findCommand = (config: Config, text: string) => {
  const [first, second] = text.split(" ");
  const subcommand = second && config.findCommand(`${first}:${second}`);
  if (subcommand) return subcommand;

  const isTopic = config.commandIDs.some((id) => id.startsWith(`${first}:`));
  if (isTopic && second && !/^[<-]/.test(second)) return;

  return config.findCommand(first);
};

describe("commands/instructions", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: undefined })
    .stdout()
    .command(["instructions"])
    .it("prints the instructions without a login", (ctx) => {
      expect(ctx.stdout.trim()).to.equal(AGENT_INSTRUCTIONS);
    });

  test
    .stdout()
    .command(["instructions", "--json"])
    .it("prints them as JSON", (ctx) => {
      expect(JSON.parse(ctx.stdout)).to.eql({
        instructions: AGENT_INSTRUCTIONS,
      });
    });

  describe("given a saved session that can't be refreshed", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: undefined })
      .stdout()
      .stub(UserConfigStore.prototype, "get", (stub) =>
        stub.returns({ userSession: factory.authenticatedSession() }),
      )
      .stub(UserConfigStore.prototype, "set", (stub) => stub.resolves())
      .stub(auth, "refreshAccessToken", (stub) =>
        stub.rejects(new Error("expired")),
      )
      .command(["instructions"])
      .it("leaves the session alone", (ctx) => {
        expect(ctx.stdout.trim()).to.equal(AGENT_INSTRUCTIONS);
        sinon.assert.notCalled(auth.refreshAccessToken as sinon.SinonStub);
        sinon.assert.notCalled(
          UserConfigStore.prototype.set as sinon.SinonStub,
        );
      });
  });

  test
    .loadConfig()
    .it("doesn't take a wrong subcommand for its parent", ({ config }) => {
      expect(findCommand(config, "commit list --json")?.id).to.equal(
        "commit:list",
      );
      expect(findCommand(config, "commit -m <message>")?.id).to.equal("commit");
      expect(findCommand(config, "mapi <path>")?.id).to.equal("mapi");
      expect(findCommand(config, "commit lst --json")).to.equal(undefined);
    });

  test
    .loadConfig()
    .it("only mentions commands and flags that exist", async ({ config }) => {
      // Commands are either on an indented line or in backticks.
      const mentions = [
        ...AGENT_INSTRUCTIONS.matchAll(/^ {4}knock (.+)$|`knock ([^`]+)`/gm),
      ].map(([, line, inline]) => line ?? inline);
      expect(mentions).to.have.length.greaterThan(20);

      await Promise.all(
        mentions
          .filter((mention) => !/^(--help|<command>)/.test(mention))
          .map(async (mention) => {
            const command = findCommand(config, mention);
            expect(command, mention).to.not.equal(undefined);

            const { flags, baseFlags, enableJsonFlag } = await command!.load();
            const known = Object.entries({ ...baseFlags, ...flags }).flatMap(
              ([name, { char }]) => [name, char],
            );
            if (enableJsonFlag) known.push("json");

            for (const flag of flagsIn(mention)) {
              expect(known, mention).to.include(flag);
            }
          }),
      );
    });
});
