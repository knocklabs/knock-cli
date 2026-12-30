import { inspect } from "node:util";

import { ux } from "@oclif/core";
import sliceAnsi from "slice-ansi";
import stringWidth from "string-width";

type Row = Record<string, unknown>;
// eslint-disable-next-line @typescript-eslint/ban-types
type AnyRow = object;

type Column<T> = {
  header?: string;
  get?: (row: T) => unknown;
  minWidth?: number;
};

type Options = { "no-truncate"?: boolean };

const terminalWidth = (): number => {
  const fixed = Number.parseInt(process.env.OCLIF_COLUMNS ?? "", 10);
  if (fixed) return fixed;
  if (!process.stdout.isTTY) return 80;
  const width = process.stdout.columns;
  return width < 1 ? 80 : Math.max(width, 40);
};

const widest = (cells: string[]): number =>
  Math.max(
    0,
    ...cells.flatMap((c) => c.split("\n").map((l) => stringWidth(l))),
  );

const capitalize = (s: string): string =>
  s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : "";

/*
 * Prints rows as a table. Ported from the `ux.table` of oclif v3, which v4
 * removed, so that our output stays the same.
 */
export const table = <T extends AnyRow>(
  data: T[],
  columnDefs: Record<string, Column<T>>,
  options: Options = {},
): void => {
  const columns = Object.entries(columnDefs).map(([key, col]) => {
    const header = col.header ?? capitalize(key.replaceAll("_", " "));
    const minWidth = Math.max(col.minWidth ?? 0, stringWidth(header) + 1);
    const cells = data.map((row) => {
      const val = col.get ? col.get(row) : (row as Row)[key] ?? "";
      return typeof val === "string"
        ? val
        : inspect(val, { breakLength: Number.POSITIVE_INFINITY });
    });
    const maxWidth =
      Math.max(minWidth - 1, stringWidth(header), widest(cells)) + 1;
    return { header, cells, minWidth, maxWidth, width: maxWidth };
  });

  const available = terminalWidth() - 2;
  const sum = (key: "width" | "minWidth") =>
    columns.reduce((total, c) => total + c[key], 0);

  if (
    !options["no-truncate"] &&
    process.stdout.isTTY &&
    sum("width") > available
  ) {
    for (const col of columns) col.width = col.minWidth;

    // Give the space that is left to the columns that need the least first.
    let spare = Math.max(0, available - sum("minWidth"));
    const byNeed = [...columns].sort(
      (a, b) => a.maxWidth - a.width - (b.maxWidth - b.width),
    );
    for (const col of byNeed) {
      const extra = Math.min(spare, col.maxWidth - col.width);
      col.width += extra;
      spare -= extra;
    }
  }

  const print = (line: string) => process.stdout.write(line + "\n");

  print(
    ux.colorize(
      "bold",
      " " + columns.map((c) => c.header.padEnd(c.width)).join(""),
    ),
  );
  print(
    ux.colorize(
      "bold",
      " " + columns.map((c) => "─".repeat(c.width - 1) + " ").join(""),
    ),
  );

  for (const i of data.keys()) {
    const lines = columns.map((c) => c.cells[i].split("\n"));
    const height = Math.max(...lines.map((l) => l.length));

    for (let n = 0; n < height; n++) {
      let out = " ";
      for (const [c, { width }] of columns.entries()) {
        const text = lines[c][n] || "";
        const visual = stringWidth(text);
        if (visual >= width) {
          const cut = sliceAnsi(text, 0, width - 2) + "… ";
          out += cut + " ".repeat(Math.max(0, width - stringWidth(cut)));
        } else {
          out += text + " ".repeat(width - visual);
        }
      }

      print(out);
    }
  }
};
