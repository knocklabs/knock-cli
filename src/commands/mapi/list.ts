import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import {
  fetchSpecFromApi,
  isDestructiveOperation,
  loadSpec,
  MapiOperation,
  specCache,
} from "@/lib/mapi-spec";

const UNTAGGED = "Other";

export default class MapiList extends BaseCommand<typeof MapiList> {
  static summary = "List the management API endpoints `knock mapi` can call.";

  static description = `
Lists every operation in the management API's OpenAPI spec, grouped by tag.
The spec is fetched from <api origin>/v1/openapi and cached for a day; pass
--refresh to fetch it again.
`.trim();

  static examples = [
    "<%= config.bin %> <%= command.id %>",
    "<%= config.bin %> <%= command.id %> --tag Sources",
    "<%= config.bin %> <%= command.id %> --search preview",
    "<%= config.bin %> <%= command.id %> --json",
  ];

  static flags = {
    tag: Flags.string({
      summary: "Only show operations with this tag (case-insensitive).",
    }),
    search: Flags.string({
      summary:
        "Only show operations whose path, summary or operation id contains this text.",
    }),
    refresh: Flags.boolean({
      summary: "Fetch the spec again instead of using the cached copy.",
    }),
  };

  static enableJsonFlag = true;

  // The spec is public, so listing works before `knock login`.
  protected requiresAuth = false;

  async run(): Promise<MapiOperation[] | void> {
    const { flags } = this.props;

    let operations: MapiOperation[];
    try {
      const spec = await loadSpec({
        cacheDir: specCache.dir(this.config),
        apiOrigin: this.sessionContext.apiOrigin,
        refresh: flags.refresh,
        fetchSpec: (origin) => fetchSpecFromApi(origin, this.config.userAgent),
        debug: (msg) => this.debug(msg),
      });
      operations = spec.operations;

      if (spec.stale) {
        this.warn(
          "Couldn't fetch the latest spec, so this list comes from an older cached copy.",
        );
      }
    } catch (error) {
      this.error(
        `Couldn't load the management API spec: ${(error as Error).message}`,
      );
    }

    const filtered = filterOperations(operations, flags.tag, flags.search);

    if (flags.json) return filtered;

    if (filtered.length === 0) {
      this.log("‣ No operations match.");
      return;
    }

    this.log(formatOperations(filtered));
  }
}

export const filterOperations = (
  operations: MapiOperation[],
  tag?: string,
  search?: string,
): MapiOperation[] => {
  const tagLower = tag?.toLowerCase();
  const searchLower = search?.toLowerCase();

  return operations.filter((op) => {
    if (tagLower && !op.tags.some((t) => t.toLowerCase() === tagLower)) {
      return false;
    }

    if (searchLower) {
      const haystack = [op.path, op.summary, op.operationId]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(searchLower)) return false;
    }

    return true;
  });
};

export const formatOperations = (operations: MapiOperation[]): string => {
  const groups = new Map<string, MapiOperation[]>();
  for (const op of operations) {
    const tag = op.tags[0] ?? UNTAGGED;
    groups.set(tag, [...(groups.get(tag) ?? []), op]);
  }

  const pathWidth = Math.max(...operations.map((op) => op.path.length));
  const lines: string[] = [];

  for (const tag of [...groups.keys()].sort()) {
    if (lines.length > 0) lines.push("");
    lines.push(tag);

    for (const op of groups.get(tag)!) {
      const note = isDestructiveOperation(op) ? "  (confirms)" : "";
      lines.push(
        `  ${op.method.padEnd(7)} ${op.path.padEnd(pathWidth)}  ${
          op.summary ?? ""
        }${note}`.trimEnd(),
      );
    }
  }

  return lines.join("\n");
};
