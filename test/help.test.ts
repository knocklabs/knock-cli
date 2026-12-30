import KnockHelp from "@/help";

import { expect, test } from "./support/oclif-test";

describe("help", () => {
  test
    .stdout()
    .loadConfig()
    .do((ctx) => new KnockHelp(ctx.config).showHelp([]))
    .it("lists every visible command", (ctx) => {
      const [, allCommands] = ctx.stdout.split("All commands:");
      const lines = allCommands.split("\n");

      for (const { id, hidden } of ctx.config.commands) {
        if (hidden || id === "knock") continue;

        const [topic, ...rest] = id.split(":");
        const line = lines.find((l) =>
          new RegExp(`^  knock ${topic} +\\S`).test(l),
        );

        expect(line, id).to.contain(rest.join(" "));
      }
    });
});
