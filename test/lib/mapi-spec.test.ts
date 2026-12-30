import * as os from "node:os";
import * as path from "node:path";

import * as fs from "fs-extra";

import { mapiSpec } from "@/../test/support/mapi-spec";
import { HttpMethod } from "@/lib/helpers/mapi";
import {
  acceptsQueryParam,
  branchHandling,
  isDestructiveOperation,
  isDestructiveRequest,
  isEnvironmentScoped,
  loadSpec,
  matchOperation,
  matchOperations,
  parseSpec,
  SPEC_FAILURE_BACKOFF_MS,
  SPEC_TTL_MS,
} from "@/lib/mapi-spec";

import { expect } from "../support/oclif-test";

const ORIGIN = "https://control.knock.app";

const operations = parseSpec(mapiSpec);

const expectRejection = async (promise: Promise<unknown>): Promise<void> => {
  let rejected = false;
  try {
    await promise;
  } catch {
    rejected = true;
  }

  expect(rejected).to.equal(true);
};

const destructive = (method: HttpMethod, p: string): boolean =>
  isDestructiveOperation(matchOperation(operations, method, p)!);
const tagsOp = () => matchOperation(operations, "GET", "/tags")!;
const previewOp = () =>
  matchOperation(operations, "POST", "/templates/preview")!;

describe("lib/mapi-spec", () => {
  describe("parseSpec", () => {
    it("reads every /v1 operation and strips the prefix", () => {
      expect(operations.map((op) => `${op.method} ${op.path}`)).to.deep.equal([
        "PUT /commits",
        "PUT /commits/promote",
        "GET /commits/{id}",
        "PUT /commits/{id}/promote",
        "GET /openapi",
        "PUT /preference_center/reset",
        "GET /sources/{key}/logs",
        "GET /tags",
        "PUT /tags/{name}",
        "DELETE /tags/{name}",
        "POST /templates/preview",
        "PUT /workflows/{key}",
        "PUT /workflows/{key}/run",
      ]);
    });

    it("merges path-level params and marks path params required", () => {
      const op = matchOperation(operations, "DELETE", "/tags/beta")!;
      expect(op.params).to.deep.equal([
        { name: "name", in: "path", required: true, description: undefined },
      ]);
    });

    it("records summary, tags and whether there is a body", () => {
      const op = matchOperation(operations, "POST", "/templates/preview")!;
      expect(op.operationId).to.equal("previewTemplate");
      expect(op.summary).to.equal("Preview a template");
      expect(op.tags).to.deep.equal(["Templates"]);
      expect(op.hasBody).to.equal(true);
    });

    it("lets an operation param replace a path-level one", () => {
      const ops = parseSpec({
        paths: {
          "/v1/x": {
            parameters: [{ name: "environment", in: "query", required: true }],
            get: {
              parameters: [
                { name: "environment", in: "query", required: false },
                { name: "environment", in: "header" },
              ],
            },
          },
        },
      });

      expect(ops[0].params).to.deep.equal([
        {
          name: "environment",
          in: "query",
          required: false,
          description: undefined,
        },
        {
          name: "environment",
          in: "header",
          required: false,
          description: undefined,
        },
      ]);
    });

    it("follows $ref params into components", () => {
      const ops = parseSpec({
        components: {
          parameters: {
            Env: { name: "environment", in: "query", required: true },
          },
        },
        paths: {
          "/v1/x": {
            get: {
              parameters: [
                { $ref: "#/components/parameters/Env" },
                { $ref: "#/components/parameters/Missing" },
                { $ref: "https://elsewhere/param" },
              ],
            },
          },
        },
      });

      expect(ops[0].params.map((p) => p.name)).to.deep.equal(["environment"]);
      expect(isEnvironmentScoped(ops[0])).to.equal(true);
    });

    it("copes with an empty or odd document", () => {
      expect(parseSpec({})).to.deep.equal([]);
      expect(
        parseSpec({ paths: { "/v1/x": null, "/v1/y": { get: 1 } } }),
      ).to.deep.equal([]);
    });
  });

  describe("matchOperations", () => {
    it("matches a concrete path to its template", () => {
      expect(
        matchOperation(operations, "GET", "/sources/stripe/logs")?.operationId,
      ).to.equal("listSourceLogs");
    });

    it("prefers literal segments over templates", () => {
      expect(
        matchOperation(operations, "PUT", "/commits/promote")?.operationId,
      ).to.equal("promoteAllCommits");
      expect(
        matchOperation(operations, "PUT", "/commits/abc/promote")?.operationId,
      ).to.equal("promoteOneCommit");
    });

    it("decodes segments before comparing literals", () => {
      expect(
        matchOperation(operations, "GET", "/sources/stripe/%6Cogs")
          ?.operationId,
      ).to.equal("listSourceLogs");
    });

    it("judges each method on its own without a method", () => {
      expect(
        matchOperations(operations, "/commits/promote").map(
          (op) => `${op.method} ${op.operationId}`,
        ),
      ).to.deep.equal(["GET getCommit", "PUT promoteAllCommits"]);
    });

    it("returns every method for a path without one", () => {
      expect(
        matchOperations(operations, "/tags/beta").map((op) => op.method),
      ).to.deep.equal(["PUT", "DELETE"]);
    });

    it("returns nothing for unknown paths or methods", () => {
      expect(matchOperations(operations, "/nope")).to.deep.equal([]);
      expect(matchOperation(operations, "PATCH", "/tags/beta")).to.equal(
        undefined,
      );
      expect(matchOperation(operations, "GET", "/tags/beta/extra")).to.equal(
        undefined,
      );
    });
  });

  describe("operation facts", () => {
    it("knows environment scope, query params and destructive methods", () => {
      const logs = matchOperation(operations, "GET", "/sources/x/logs")!;
      const tags = matchOperation(operations, "GET", "/tags")!;
      const del = matchOperation(operations, "DELETE", "/tags/x")!;

      expect(isEnvironmentScoped(logs)).to.equal(true);
      expect(isEnvironmentScoped(tags)).to.equal(false);
      expect(acceptsQueryParam(logs, "event")).to.equal(true);
      expect(acceptsQueryParam(logs, "key")).to.equal(false);
      expect(isDestructiveOperation(del)).to.equal(true);
      expect(isDestructiveOperation(tags)).to.equal(false);
    });
  });

  describe("isDestructiveOperation", () => {
    it("asks for DELETEs and one-way actions", () => {
      expect(destructive("DELETE", "/tags/beta")).to.equal(true);
      expect(destructive("PUT", "/commits")).to.equal(true);
      expect(destructive("PUT", "/commits/promote")).to.equal(true);
      expect(destructive("PUT", "/commits/abc/promote")).to.equal(true);
      expect(destructive("PUT", "/workflows/welcome/run")).to.equal(true);
      expect(destructive("PUT", "/preference_center/reset")).to.equal(true);
    });

    it("doesn't ask for reads, previews or upserts", () => {
      expect(destructive("GET", "/tags")).to.equal(false);
      expect(destructive("PUT", "/tags/beta")).to.equal(false);
      expect(isDestructiveOperation(previewOp())).to.equal(false);
    });

    it("uses the template, so a workflow keyed run is a plain upsert", () => {
      expect(destructive("PUT", "/workflows/run")).to.equal(false);
    });
  });

  describe("isDestructiveRequest (no spec)", () => {
    it("judges the concrete path, erring towards asking", () => {
      expect(isDestructiveRequest("DELETE", "/anything")).to.equal(true);
      expect(isDestructiveRequest("PUT", "/commits")).to.equal(true);
      expect(isDestructiveRequest("PUT", "/commits/promote")).to.equal(true);
      expect(isDestructiveRequest("POST", "/broadcasts/b/send")).to.equal(true);
      expect(isDestructiveRequest("PUT", "/broadcasts/b/cancel")).to.equal(
        true,
      );
      expect(isDestructiveRequest("PUT", "/audiences/a/discard")).to.equal(
        true,
      );
      expect(isDestructiveRequest("PUT", "/workflows/run")).to.equal(true);
      expect(isDestructiveRequest("PUT", "/workflows/%72un")).to.equal(true);
      expect(isDestructiveRequest("GET", "/commits/promote")).to.equal(false);
      expect(isDestructiveRequest("PUT", "/tags/beta")).to.equal(false);
      expect(isDestructiveRequest("PUT", "/commits/abc")).to.equal(false);
    });
  });

  describe("branchHandling", () => {
    it("sends a branch the endpoint takes", () => {
      expect(branchHandling(previewOp(), true)).to.equal("send");
      expect(branchHandling(previewOp(), false)).to.equal("send");
    });

    it("drops a .knockbranch branch the endpoint doesn't take", () => {
      expect(branchHandling(tagsOp(), true)).to.equal("drop");
    });

    it("keeps but warns about a typed branch the endpoint doesn't take", () => {
      expect(branchHandling(tagsOp(), false)).to.equal("warn");
    });
  });

  describe("loadSpec", () => {
    let cacheDir: string;
    let fetches: number;
    let now: number;

    const opts = (extra = {}) => ({
      cacheDir,
      apiOrigin: ORIGIN,
      now: () => now,
      fetchSpec: async () => {
        fetches++;
        return mapiSpec;
      },
      ...extra,
    });

    beforeEach(() => {
      cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "mapi-spec-"));
      fetches = 0;
      now = 1_000_000;
    });

    afterEach(() => {
      fs.removeSync(cacheDir);
    });

    it("fetches once, then serves from cache within the TTL", async () => {
      const first = await loadSpec(opts());
      now += SPEC_TTL_MS - 1;
      const second = await loadSpec(opts());

      expect(fetches).to.equal(1);
      expect(second.operations).to.deep.equal(first.operations);
      expect(second.stale).to.equal(false);
    });

    it("fetches again after the TTL, or with refresh", async () => {
      await loadSpec(opts());
      now += SPEC_TTL_MS;
      await loadSpec(opts());
      await loadSpec(opts({ refresh: true }));

      expect(fetches).to.equal(3);
    });

    it("keeps a separate cache per API origin", async () => {
      await loadSpec(opts());
      await loadSpec(opts({ apiOrigin: "http://localhost:4000" }));

      expect(fetches).to.equal(2);
    });

    it("falls back to an expired cache, marked stale, when a fetch fails", async () => {
      await loadSpec(opts());
      now += SPEC_TTL_MS * 2;

      const spec = await loadSpec(
        opts({
          fetchSpec: async () => {
            throw new Error("offline");
          },
        }),
      );

      expect(spec.stale).to.equal(true);
      expect(spec.operations.length).to.be.greaterThan(0);
    });

    it("throws when there's no spec at all", async () => {
      let error: Error | undefined;
      try {
        await loadSpec(
          opts({
            fetchSpec: async () => {
              throw new Error("offline");
            },
          }),
        );
      } catch (error_) {
        error = error_ as Error;
      }

      expect(error?.message).to.equal("offline");
    });

    it("with backoff, skips fetching for a while after a failure", async () => {
      const failing = {
        backoffAfterFailure: true,
        fetchSpec: async () => {
          fetches++;
          throw new Error("offline");
        },
      };

      const errors: string[] = [];
      for (const step of [0, 60_000, SPEC_FAILURE_BACKOFF_MS]) {
        now += step;
        try {
          // eslint-disable-next-line no-await-in-loop
          await loadSpec(opts(failing));
        } catch (error) {
          errors.push((error as Error).message);
        }
      }

      // Fetched, skipped, then fetched again once the backoff ran out.
      expect(fetches).to.equal(2);
      expect(errors).to.deep.equal([
        "offline",
        "the last fetch failed less than 10 minutes ago",
        "offline",
      ]);
    });

    it("with backoff, serves an expired cache without fetching", async () => {
      await loadSpec(opts());
      now += SPEC_TTL_MS;
      await loadSpec(
        opts({
          fetchSpec: async () => {
            throw new Error("offline");
          },
        }),
      );

      const spec = await loadSpec(opts({ backoffAfterFailure: true }));
      expect(spec.stale).to.equal(true);
      expect(fetches).to.equal(1);
    });

    it("without backoff, always tries again", async () => {
      const failing = {
        fetchSpec: async () => {
          fetches++;
          throw new Error("offline");
        },
      };
      await expectRejection(loadSpec(opts(failing)));
      await expectRejection(loadSpec(opts(failing)));

      expect(fetches).to.equal(2);
    });

    it("clears the backoff after a good fetch", async () => {
      await expectRejection(
        loadSpec(
          opts({
            fetchSpec: async () => {
              throw new Error("offline");
            },
          }),
        ),
      );
      await loadSpec(opts({ refresh: true }));
      now += SPEC_TTL_MS;
      await loadSpec(opts({ backoffAfterFailure: true }));

      expect(fetches).to.equal(2);
    });

    it("ignores a corrupt cache file", async () => {
      await loadSpec(opts());
      for (const file of fs.readdirSync(cacheDir)) {
        fs.writeFileSync(path.join(cacheDir, file), "{not json");
      }

      await loadSpec(opts());
      expect(fetches).to.equal(2);
    });
  });
});
