import * as os from "node:os";
import * as path from "node:path";

import { Config } from "@oclif/core";
import * as fs from "fs-extra";
import nock from "nock";

import { mapiSpec } from "@/../test/support/mapi-spec";
import { specCache } from "@/lib/mapi-spec";

import { expect, test } from "../../support/oclif-test";

const API = "https://control.knock.app";

describe("commands/mapi/list", () => {
  let cacheDir: string;

  before(async () => {
    await Config.load(process.cwd());
  });

  beforeEach(() => {
    cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), "mapi-list-"));
    nock.disableNetConnect();
  });

  afterEach(() => {
    fs.removeSync(cacheDir);
    nock.cleanAll();
    nock.enableNetConnect();
  });

  const run = () =>
    test.stub(specCache, "dir", (stub) => stub.callsFake(() => cacheDir));

  run()
    .nock(API, (api) => api.get("/v1/openapi").reply(200, mapiSpec))
    .stdout()
    .command(["mapi list"])
    .it("lists operations grouped by tag, without logging in", (ctx) => {
      expect(ctx.stdout).to.contain("Sources\n  GET     /sources/{key}/logs");
      expect(ctx.stdout).to.contain("List source logs");
      expect(ctx.stdout).to.match(
        /DELETE\s+\/tags\/{name}\s+Delete a tag {2}\(confirms\)/,
      );
      expect(ctx.stdout).to.contain("Other\n  GET     /openapi");
      expect(ctx.stdout).not.to.contain("/private");
    });

  run()
    .nock(API, (api) => api.get("/v1/openapi").reply(200, mapiSpec))
    .stdout()
    .command(["mapi list", "--tag", "tags"])
    .it("filters by tag, ignoring case", (ctx) => {
      expect(ctx.stdout.trim().split("\n")).to.have.length(4);
      expect(ctx.stdout).not.to.contain("Sources");
    });

  run()
    .nock(API, (api) => api.get("/v1/openapi").reply(200, mapiSpec))
    .stdout()
    .command(["mapi list", "--search", "PREVIEW", "--json"])
    .it("searches and prints JSON", (ctx) => {
      const ops = JSON.parse(ctx.stdout);
      expect(
        ops.map((op: { operationId: string }) => op.operationId),
      ).to.deep.equal(["previewTemplate"]);
    });

  run()
    .nock(API, (api) => api.get("/v1/openapi").reply(200, mapiSpec))
    .stdout()
    .command(["mapi list", "--search", "nothing-like-this"])
    .it("says when nothing matches", (ctx) => {
      expect(ctx.stdout).to.contain("No operations match");
    });

  run()
    .nock(API, (api) => api.get("/v1/openapi").reply(503, {}))
    .stdout()
    .command(["mapi list"])
    .catch(
      /Couldn't load the management API spec: GET \/v1\/openapi returned 503/,
    )
    .it("explains when the spec can't be loaded");

  describe("with a cached spec", () => {
    run()
      .do(async () => {
        // Prime the cache with one fetch.
        nock(API).get("/v1/openapi").reply(200, mapiSpec);
        await Config.load(process.cwd()).then((config) =>
          config.runCommand("mapi:list", ["--json"]),
        );
      })
      .stdout()
      .command(["mapi list", "--json"])
      .it("serves it without a second fetch", (ctx) => {
        // nock has no second reply queued, so a fetch would fail the run.
        expect(ctx.stdout).to.contain("listTags");
      });

    run()
      .do(async () => {
        nock(API).get("/v1/openapi").reply(200, mapiSpec);
        await Config.load(process.cwd()).then((config) =>
          config.runCommand("mapi:list", ["--json"]),
        );
        nock(API).get("/v1/openapi").reply(200, { paths: {} });
      })
      .stdout()
      .command(["mapi list", "--refresh", "--json"])
      .it("fetches again with --refresh", (ctx) => {
        expect(
          JSON.parse(ctx.stdout.split("\n").slice(-2).join("")),
        ).to.deep.equal([]);
      });
  });
});
