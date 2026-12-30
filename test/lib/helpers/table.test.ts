import { expect } from "chai";
import { fancy } from "fancy-test";

import { table } from "@/lib/helpers/table";

const rows = [
  { key: "a", last_used: "today" },
  { key: "日本", last_used: "one\ntwo" },
];

describe("lib/helpers/table", () => {
  fancy
    .env({ FORCE_COLOR: "0" })
    .stdout()
    .it("aligns wide characters and splits multi-line cells", (ctx) => {
      table(rows, { key: { minWidth: 8 }, last_used: {} });

      expect(ctx.stdout.split("\n").map((l) => l.trimEnd())).to.eql([
        " Key     Last used",
        " ─────── ─────────",
        " a       today",
        " 日本    one",
        "         two",
        "",
      ]);
    });

  fancy
    .stdout()
    .it("reads a column with its getter and shows other types", (ctx) => {
      table(rows, {
        size: { header: "Size", get: (row) => row.key.length },
        missing: {},
      });

      expect(ctx.stdout).to.match(/Size +Missing/);
      expect(ctx.stdout).to.match(/\n 2 +\n/);
      expect(ctx.stdout).to.not.contain("undefined");
    });

  describe("given a terminal that is too narrow", () => {
    const { isTTY } = process.stdout;

    beforeEach(() => {
      process.stdout.isTTY = true;
    });

    afterEach(() => {
      process.stdout.isTTY = isTTY;
    });

    const wide = [{ id: "abc", text: "x".repeat(100) }];

    fancy
      .env({ OCLIF_COLUMNS: "40" })
      .stdout()
      .it("shortens the columns that need the most space", (ctx) => {
        table(wide, { id: {}, text: {} });

        expect(ctx.stdout).to.contain(" abc x");
        expect(ctx.stdout).to.contain("x… ");
        expect(ctx.stdout).to.not.contain("x".repeat(40));
      });

    fancy
      .env({ OCLIF_COLUMNS: "40" })
      .stdout()
      .it("keeps the full text with no-truncate", (ctx) => {
        table(wide, { id: {}, text: {} }, { "no-truncate": true });

        expect(ctx.stdout).to.contain("x".repeat(100));
      });
  });
});
