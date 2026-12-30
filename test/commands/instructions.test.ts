import { expect, test } from "@oclif/test";

import { AGENT_INSTRUCTIONS } from "@/lib/agent-instructions";

// The flags typed on a line, without their values.
const flagsIn = (text: string): string[] =>
  [...text.matchAll(/(?<=\s)--?([a-z][a-z-]*)/g)].map(([, name]) => name);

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
            // The longest run of leading words that names a command.
            const words = mention.split(" ");
            const command = [2, 1]
              .map((n) => config.findCommand(words.slice(0, n).join(":")))
              .find(Boolean);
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
