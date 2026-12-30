import * as os from "node:os";
import * as path from "node:path";

import { Config } from "@oclif/core";
import enquirer from "enquirer";
import * as fs from "fs-extra";
import nock from "nock";
import * as sinon from "sinon";

import { useBranchFile } from "@/../test/support";
import { mapiSpec } from "@/../test/support/mapi-spec";
import { sandboxDir } from "@/lib/helpers/const";
import { terminal } from "@/lib/helpers/ux";
import { specCache } from "@/lib/mapi-spec";

import { expect, test } from "../../support/oclif-test";

const API = "https://control.knock.app";

const page = (names: string[], after: string | null) => ({
  entries: names.map((name) => ({ name })),
  page_info: { after, before: null, page_size: names.length },
});

describe("commands/mapi", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  // Every test gets its own empty spec cache, so a spec cached by an earlier
  // run (or by the developer's own CLI) can't change the outcome. With the
  // network disabled, the spec fetch fails and the command carries on
  // without it, unless a test mocks GET /v1/openapi.
  let specDir: string;

  beforeEach(() => {
    nock.disableNetConnect();
    specDir = fs.mkdtempSync(path.join(os.tmpdir(), "mapi-test-"));
    sinon.stub(specCache, "dir").callsFake(() => specDir);
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
    (specCache.dir as sinon.SinonStub).restore();
    fs.removeSync(specDir);
  });

  describe("given a GET path", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/tags")
          .matchHeader("authorization", "Bearer valid-token")
          .reply(200, { entries: [{ name: "beta" }] }),
      )
      .stdout()
      .command(["mapi", "/tags"])
      .it("sends the request with the token and prints the body", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          entries: [{ name: "beta" }],
        });
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) => api.get("/v1/tags").reply(200, { entries: [] }))
      .stdout()
      .command(["mapi", "/v1/tags", "--raw"])
      .it("accepts a leading /v1 and prints compact JSON", (ctx) => {
        expect(ctx.stdout).to.equal('{"entries":[]}\n');
      });
  });

  describe("given --environment, --branch, --param and a query in the path", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/sources/stripe/logs")
          .query({
            environment: "production",
            branch: "my-branch",
            event: "invoice.paid",
            starting_at: "2026-12-01T00:00:00Z",
            "ids[]": ["a", "b"],
          })
          .reply(200, { entries: [] }),
      )
      .stdout()
      .command([
        "mapi",
        "/sources/stripe/logs?event=invoice.paid",
        "--environment",
        "production",
        "--branch",
        "my-branch",
        "-p",
        "starting_at=2026-12-01T00:00:00Z",
        "-p",
        "ids[]=a",
        "-p",
        "ids[]=b",
      ])
      .it("sends them all as query params", (ctx) => {
        expect(ctx.stdout).to.contain("entries");
      });
  });

  describe("given no --environment", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/channel_providers")
          .query((q) => Object.keys(q).length === 0)
          .reply(200, { entries: [] }),
      )
      .stdout()
      .command(["mapi", "/channel_providers"])
      .it("sends no environment param, so control uses the default");
  });

  describe("given -f and -F fields", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .put("/v1/tags/beta", {
            tag: { description: "Beta", color: "blue", priority: 2 },
          })
          .reply(200, { tag: { name: "beta" } }),
      )
      .stdout()
      .command([
        "mapi",
        "/tags/beta",
        "-X",
        "PUT",
        "-f",
        "tag[description]=Beta",
        "-f",
        "tag[color]=blue",
        "-F",
        "tag[priority]=2",
      ])
      .it("sends a nested JSON body", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({ tag: { name: "beta" } });
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .post("/v1/templates/preview", { channel_type: "email" })
          .query({ environment: "development" })
          .reply(200, { result: "ok" }),
      )
      .stdout()
      .command([
        "mapi",
        "/templates/preview",
        "-f",
        "channel_type=email",
        "--environment",
        "development",
      ])
      .it("defaults to POST when a body is given");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/webhooks")
          .query({ active: "true", "filter[type]": "message.sent" })
          .reply(200, { entries: [] }),
      )
      .stdout()
      .command([
        "mapi",
        "/webhooks",
        "-X",
        "GET",
        "-F",
        "active=true",
        "-f",
        "filter[type]=message.sent",
      ])
      .it("sends fields as query params on GET");
  });

  describe("given --input", () => {
    const inputPath = path.resolve(sandboxDir, "mapi-input.json");

    beforeEach(() => {
      fs.outputJsonSync(inputPath, { email_layout: { name: "Default" } });
    });

    afterEach(() => {
      fs.removeSync(sandboxDir);
    });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .post("/v1/email_layouts/preview", {
            email_layout: { name: "Default" },
          })
          .reply(200, { html_content: "<p></p>" }),
      )
      .stdout()
      .command(["mapi", "/email_layouts/preview", "--input", inputPath])
      .it("sends the file as the body, with POST", (ctx) => {
        expect(ctx.stdout).to.contain("html_content");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/tags", "--input", inputPath, "-f", "tag[name]=x"])
      .exit(2)
      .it("can't be combined with fields");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/tags", "-X", "GET", "--input", inputPath])
      .catch(/--input can't be used with GET/)
      .it("can't be used with GET");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() => fs.outputFileSync(inputPath, "not json"))
      .stdout()
      .command(["mapi", "/tags/x", "-X", "PUT", "--input", inputPath])
      .catch(/isn't valid JSON/)
      .it("rejects a body that isn't JSON");

    for (const [label, text] of [
      ["a number", "5"],
      ["null", "null"],
      ["a string", '"abc"'],
    ]) {
      test
        .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
        .do(() => fs.outputFileSync(inputPath, text))
        .stdout()
        .command(["mapi", "/tags/x", "-X", "PUT", "--input", inputPath])
        .catch(/must be a JSON object or array/)
        .it(`rejects ${label} as the body`);
    }

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/tags/x", "-X", "PUT", "--input", "nope.json"])
      .catch(/Could not read --input file "nope.json"/)
      .it("reports a missing file");
  });

  describe("given --header", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api.get("/v1/tags").matchHeader("x-request-id", "abc").reply(200, {}),
      )
      .stdout()
      .command(["mapi", "/tags", "-H", "X-Request-Id: abc"])
      .it("sends the header");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/tags", "-H", "Authorization: Bearer other"])
      .catch(/can't be overridden/)
      .it("refuses to override Authorization");
  });

  describe("given a path outside /v1", () => {
    for (const bad of [
      "https://evil.test/v1/tags",
      "//evil.test/tags",
      "/../private/tasks/run",
      "/%2e%2e/agent/sessions",
    ]) {
      test
        .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
        .stdout()
        .command(["mapi", bad])
        .catch(/Invalid path/)
        .it(`refuses ${bad} without sending anything`);
    }
  });

  describe("given an error response", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api.put("/v1/tags/beta").reply(422, {
          code: "invalid_params",
          message: "The request is invalid.",
        }),
      )
      .stdout()
      .stderr()
      .command(["mapi", "/tags/beta", "-X", "PUT", "-f", "tag[color]=x"])
      .exit(1)
      .it("prints the body and exits 1", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          code: "invalid_params",
          message: "The request is invalid.",
        });
        expect(ctx.stderr).to.contain("PUT /tags/beta → 422");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) => api.get("/v1/tags/missing").reply(404, {}))
      .stdout()
      .stderr()
      .command(["mapi", "/tags/missing", "--silent"])
      .exit(1)
      .it("prints nothing with --silent", (ctx) => {
        expect(ctx.stdout).to.equal("");
        expect(ctx.stderr).to.equal("");
      });
  });

  describe("given --include", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/tags")
          .reply(200, { entries: [] }, { "x-request-id": "r1" }),
      )
      .stdout()
      .command(["mapi", "/tags", "-i", "--raw"])
      .it("prints status and headers first", (ctx) => {
        expect(ctx.stdout).to.match(/^HTTP 200/);
        expect(ctx.stdout).to.contain("x-request-id: r1");
        expect(ctx.stdout).to.contain('{"entries":[]}');
      });
  });

  describe("given --verbose", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "secret-token" })
      .nock(API, (api) => api.get("/v1/tags").reply(200, {}))
      .stdout()
      .stderr()
      .command(["mapi", "/tags", "--verbose"])
      .it("prints the request on stderr with the token redacted", (ctx) => {
        expect(ctx.stderr).to.contain(
          "> GET https://control.knock.app/v1/tags",
        );
        expect(ctx.stderr).to.contain("Authorization: Bearer ***");
        expect(ctx.stderr).to.contain("< HTTP 200");
        expect(ctx.stderr).not.to.contain("secret-token");
      });
  });

  describe("given --dry-run", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "secret-token" })
      .stdout()
      .command([
        "mapi",
        "/tags/beta",
        "-X",
        "PUT",
        "-f",
        "tag[description]=Beta",
        "--environment",
        "development",
        "--dry-run",
      ])
      .it("prints the request and sends nothing", (ctx) => {
        // nock has disabled the network, so any request would fail the test.
        expect(ctx.stdout).to.contain(
          "PUT https://control.knock.app/v1/tags/beta?environment=development",
        );
        expect(ctx.stdout).to.contain("Authorization: Bearer ***");
        expect(ctx.stdout).to.contain('"description": "Beta"');
        expect(ctx.stdout).not.to.contain("secret-token");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/webhooks/wh_1", "-X", "DELETE", "--dry-run"])
      .it("says a DELETE would ask first, without prompting", (ctx) => {
        expect(ctx.stdout).to.contain("Would ask for confirmation");
      });
  });

  describe("given a DELETE", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: true }),
      )
      .nock(API, (api) =>
        api
          .delete("/v1/webhooks/wh_1")
          .query({ environment: "development" })
          .reply(200, { result: "success" }),
      )
      .stdout()
      .command([
        "mapi",
        "/webhooks/wh_1",
        "-X",
        "DELETE",
        "--environment",
        "development",
      ])
      .it("asks first, then sends it", (ctx) => {
        sinon.assert.calledOnce(enquirer.prototype.prompt as sinon.SinonStub);
        const [{ message }] = (enquirer.prototype.prompt as sinon.SinonStub)
          .firstCall.args as [{ message: string }];
        expect(message).to.contain("DELETE /v1/webhooks/wh_1");
        expect(message).to.contain("environment: development");
        expect(ctx.stdout).to.contain("success");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command(["mapi", "/tags/beta", "-X", "DELETE"])
      .catch(/Request cancelled/)
      .it("sends nothing when declined");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(terminal, "isInteractive", (stub) => stub.returns(false))
      .stdout()
      .command(["mapi", "/tags/beta", "-X", "delete"])
      .catch(/not an interactive terminal\. Pass --force/)
      .it("refuses without a terminal or --force");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(terminal, "isInteractive", (stub) => stub.returns(false))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.rejects(new Error("no")),
      )
      .nock(API, (api) =>
        api.delete("/v1/tags/beta").reply(200, { result: "success" }),
      )
      .stdout()
      .command(["mapi", "/tags/beta", "-X", "DELETE", "--force"])
      .it("skips the prompt with --force", () => {
        sinon.assert.notCalled(enquirer.prototype.prompt as sinon.SinonStub);
      });
  });

  describe("given --json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) => api.get("/v1/tags").reply(200, { entries: [] }))
      .stdout()
      .command(["mapi", "/tags", "--json"])
      .it("prints only the body, as compact JSON", (ctx) => {
        expect(ctx.stdout).to.equal('{"entries":[]}\n');
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["mapi", "/tags", "--json", "--include"])
      .exit(2)
      .it("can't be combined with --include");
  });

  describe("given an API origin with a path prefix", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock("https://proxy.local", (api) =>
        api.get("/knock/v1/tags").reply(200, { entries: [] }),
      )
      .stdout()
      .command(["mapi", "/tags", "--api-origin", "https://proxy.local/knock"])
      .it("sends the request under the prefix");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command([
        "mapi",
        "/tags",
        "--api-origin",
        "https://proxy.local/knock",
        "--dry-run",
      ])
      .it("shows the prefix in a dry run", (ctx) => {
        expect(ctx.stdout).to.contain("GET https://proxy.local/knock/v1/tags");
      });
  });

  describe("given both --branch and a branch query param", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/workflows", "-p", "branch=a", "--branch", "b"])
      .catch(/Pass branch once/)
      .it("refuses a typed --branch that clashes");
  });

  describe("given both --environment and an environment query param", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command([
        "mapi",
        "/tags?environment=production",
        "--environment",
        "development",
      ])
      .catch(/Pass environment once/)
      .it("refuses the ambiguous request");
  });

  describe("given --paginate", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/sources/stripe/events")
          .query({ environment: "development", limit: "2" })
          .reply(200, page(["a", "b"], "c1"))
          .get("/v1/sources/stripe/events")
          .query({ environment: "development", limit: "2", after: "c1" })
          .reply(200, page(["c", "d"], "c2"))
          .get("/v1/sources/stripe/events")
          .query({ environment: "development", limit: "2", after: "c2" })
          .reply(200, page(["e"], null)),
      )
      .stdout()
      .command([
        "mapi",
        "/sources/stripe/events",
        "--environment",
        "development",
        "--limit",
        "2",
        "--paginate",
      ])
      .it("follows page_info.after and merges every entry", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          entries: ["a", "b", "c", "d", "e"].map((name) => ({ name })),
          page_info: { after: null, before: null, page_size: 1 },
        });
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/webhooks")
          .reply(200, page(["a"], "c1"))
          .get("/v1/webhooks")
          .query({ after: "c1" })
          .reply(200, page(["b"], "c2")),
      )
      .stdout()
      .stderr()
      .command(["mapi", "/webhooks", "--paginate", "--max-pages", "2"])
      .it("stops at --max-pages and says how to carry on", (ctx) => {
        expect(JSON.parse(ctx.stdout).entries).to.have.length(2);
        expect(ctx.stderr).to.contain("Stopped after 2 pages (--max-pages 2)");
        expect(ctx.stderr).to.contain("again with after=c2");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/webhooks", "-p", "before=b0", "--paginate"])
      .catch(/can't start from a before cursor/)
      .it("refuses a before cursor");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/webhooks")
          .reply(200, page(["a"], "c1"))
          .get("/v1/webhooks")
          .query({ after: "c1" })
          .reply(500, { message: "boom" }),
      )
      .stdout()
      .stderr()
      .command(["mapi", "/webhooks", "--paginate"])
      .exit(1)
      .it("keeps the pages it got, reports the failure and exits 1", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          entries: [{ name: "a" }],
          page_info: { after: "c1", before: null, page_size: 1 },
        });
        expect(ctx.stderr).to.contain(
          'Page 2 failed, so the output has the 1 entries from the first 1 pages. it returned 500: {"message":"boom"}',
        );
        expect(ctx.stderr).to.contain("again with after=c1");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) => api.get("/v1/tags").reply(200, { entries: [] }))
      .stdout()
      .stderr()
      .command(["mapi", "/tags", "--paginate"])
      .it("prints an unpaginated response as it came", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({ entries: [] });
        expect(ctx.stderr).to.contain("nothing to follow");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/webhooks")
          .reply(200, page(["a"], "c1"))
          .get("/v1/webhooks")
          .query({ after: "c1" })
          .replyWithError("socket hang up"),
      )
      .stdout()
      .stderr()
      .command(["mapi", "/webhooks", "--paginate"])
      .exit(1)
      .it("keeps the pages it got when a later request errors", (ctx) => {
        expect(JSON.parse(ctx.stdout).entries).to.have.length(1);
        expect(ctx.stderr).to.contain("the request failed: socket hang up");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/webhooks")
          .reply(200, page(["a"], "c1"))
          .get("/v1/webhooks")
          .query({ after: "c1" })
          .reply(200, page(["a"], "c1")),
      )
      .stdout()
      .stderr()
      .command(["mapi", "/webhooks", "--paginate"])
      .it("stops when the cursor doesn't move", (ctx) => {
        expect(JSON.parse(ctx.stdout).entries).to.have.length(2);
        expect(ctx.stderr).to.contain("didn't move past c1");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) => {
        let scope = api
          .get("/v1/webhooks")
          .reply(200, page(["p1"], "c1"), { "content-length": "99" });
        for (let i = 1; i < 50; i++) {
          scope = scope
            .get("/v1/webhooks")
            .query({ after: `c${i}` })
            .reply(200, page([`p${i + 1}`], `c${i + 1}`), {
              "content-length": "99",
            });
        }
      })
      .stdout()
      .stderr()
      .command(["mapi", "/webhooks", "--paginate", "-i"])
      .it("stops at the default 50 pages and drops content-length", (ctx) => {
        expect(ctx.stderr).to.contain(
          "the default limit of 50 pages; raise it with --max-pages",
        );
        expect(ctx.stdout).not.to.contain("content-length");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/webhooks")
          .reply(200, { ...page(["a"], "c1"), meta: { total: 2 } })
          .get("/v1/webhooks")
          .query({ after: "c1" })
          .reply(200, { ...page(["b"], null), meta: { total: 2 } }),
      )
      .stdout()
      .command(["mapi", "/webhooks", "--paginate"])
      .it("keeps other top-level fields from the first page", (ctx) => {
        expect(JSON.parse(ctx.stdout).meta).to.deep.equal({ total: 2 });
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/webhooks", "--paginate", "--dry-run"])
      .it("says how many pages a dry run would follow", (ctx) => {
        expect(ctx.stdout).to.contain(
          "# Would follow page_info.after for up to 50 pages.",
        );
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/webhooks/w1", "-X", "DELETE", "--limit", "5"])
      .catch(/--limit only works with GET/)
      .it("refuses --limit on other methods");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/tags/x", "-X", "PUT", "--paginate"])
      .catch(/--paginate only works with GET/)
      .it("refuses non-GET requests");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["mapi", "/tags", "--max-pages", "3"])
      .exit(2)
      .it("needs --paginate for --max-pages");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "/tags?limit=5", "--limit", "10"])
      .catch(/Pass limit once/)
      .it("refuses two limits");
  });

  describe("given --describe", () => {
    const withSpec = (reply: [number, unknown] = [200, mapiSpec]) =>
      test
        .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
        .nock(API, (api) => api.get("/v1/openapi").reply(...reply));

    withSpec()
      .stdout()
      .command(["mapi", "/sources/stripe/logs", "--describe"])
      .it("prints the matching operation and sends nothing else", (ctx) => {
        expect(ctx.stdout).to.contain(
          "GET /v1/sources/{key}/logs  (listSourceLogs)",
        );
        expect(ctx.stdout).to.contain("List source logs");
        expect(ctx.stdout).to.contain("Path params:\n  key");
        expect(ctx.stdout).to.contain("environment (required)");
        expect(ctx.stdout).to.contain("event  Filter by event.");
        expect(ctx.stdout).to.contain("Body: none");
        expect(ctx.stdout).to.contain("Environment-scoped: yes");
        expect(ctx.stdout).to.contain("Asks for confirmation: no");
      });

    withSpec()
      .stdout()
      .command(["mapi", "/tags/beta", "--describe"])
      .it("prints every method for the path without -X", (ctx) => {
        expect(ctx.stdout).to.contain("PUT /v1/tags/{name}  (upsertTag)");
        expect(ctx.stdout).to.contain("DELETE /v1/tags/{name}  (deleteTag)");
        expect(ctx.stdout).to.contain("Body: JSON");
        expect(ctx.stdout).to.contain("Asks for confirmation: yes");
      });

    withSpec()
      .stdout()
      .command(["mapi", "/tags/beta", "-X", "DELETE", "--describe"])
      .it("narrows to one method with -X", (ctx) => {
        expect(ctx.stdout).not.to.contain("upsertTag");
        expect(ctx.stdout).to.contain("deleteTag");
      });

    withSpec()
      .stdout()
      .command(["mapi", "/nope", "--describe"])
      .catch(/The API spec has no operation for \/nope/)
      .it("says when nothing matches");

    withSpec([503, {}])
      .stdout()
      .command(["mapi", "/tags", "--describe"])
      .catch(
        /Couldn't load the management API spec, so there is nothing to describe: GET \/v1\/openapi returned 503/,
      )
      .it("explains why the spec can't be loaded");

    test
      .env({ KNOCK_SERVICE_TOKEN: undefined })
      .nock(API, (api) => api.get("/v1/openapi").reply(200, mapiSpec))
      .stdout()
      .command(["mapi", "/tags", "--describe"])
      .it("works before logging in", (ctx) => {
        expect(ctx.stdout).to.contain("listTags");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: undefined })
      .stdout()
      .command(["mapi", "/tags"])
      .catch(/Authentication required\./)
      .it("still needs a login to send a request");

    withSpec()
      .stdout()
      .command(["mapi", "/commits/promote", "--describe", "--json"])
      .it("prints JSON with --json", (ctx) => {
        const ops = JSON.parse(ctx.stdout);
        expect(
          ops.map((op: { operationId: string; confirms: boolean }) => [
            op.operationId,
            op.confirms,
          ]),
        ).to.deep.equal([
          ["getCommit", false],
          ["promoteAllCommits", true],
        ]);
      });

    withSpec()
      .stdout()
      .command(["mapi", "/tags/beta", "-f", "tag[color]=x", "--describe"])
      .catch(/The API spec has no operation for POST \/tags\/beta/)
      .it("describes the method a body implies");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/openapi")
          .reply(200, mapiSpec)
          .get("/v1/openapi")
          .reply(200, { paths: {} }),
      )
      .stdout()
      .do(async () => {
        // The first describe caches the spec.
        const config = await Config.load(process.cwd());
        await config.runCommand("mapi", ["/tags", "--describe"]);
      })
      .command(["mapi", "/tags", "--describe", "--refresh"])
      .catch(/no operation for \/tags/)
      .it("--refresh fetches the spec again");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["mapi", "https://evil.test/tags", "--describe"])
      .catch(/Invalid path/)
      .it("still validates the path");
  });

  describe("given a one-way action", () => {
    const withSpec = () =>
      test
        .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
        .stub(terminal, "isInteractive", (stub) => stub.returns(true))
        .nock(API, (api) => api.get("/v1/openapi").reply(200, mapiSpec));

    withSpec()
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command([
        "mapi",
        "/commits/promote",
        "-X",
        "PUT",
        "-p",
        "to_environment=production",
      ])
      .catch(/Request cancelled/)
      .it("asks before promoting, naming the operation", () => {
        const [{ message }] = (enquirer.prototype.prompt as sinon.SinonStub)
          .firstCall.args as [{ message: string }];
        expect(message).to.contain(
          "PUT /v1/commits/promote (Promote all changes)",
        );
        expect(message).to.contain("takes no environment");
        expect(message).not.to.contain("[environment");
      });

    withSpec()
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: true }),
      )
      .nock(API, (api) =>
        api
          .put("/v1/workflows/welcome/run", { recipients: ["u1"] })
          .query({ environment: "development" })
          .reply(200, { workflow_run_id: "r1" }),
      )
      .stdout()
      .command([
        "mapi",
        "/workflows/welcome/run",
        "-X",
        "PUT",
        "--environment",
        "development",
        "-f",
        "recipients[]=u1",
      ])
      .it("asks before running a workflow, then sends it", (ctx) => {
        sinon.assert.calledOnce(enquirer.prototype.prompt as sinon.SinonStub);
        expect(ctx.stdout).to.contain("r1");
      });

    withSpec()
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.rejects(new Error("should not prompt")),
      )
      .nock(API, (api) =>
        api
          .put("/v1/workflows/run", { workflow: { name: "Run" } })
          .query({ environment: "development" })
          .reply(200, { workflow: { key: "run" } }),
      )
      .stdout()
      .command([
        "mapi",
        "/workflows/run",
        "-X",
        "PUT",
        "-f",
        "workflow[name]=Run",
        "--environment",
        "development",
      ])
      .it("doesn't ask to upsert a workflow keyed run", (ctx) => {
        sinon.assert.notCalled(enquirer.prototype.prompt as sinon.SinonStub);
        expect(ctx.stdout).to.contain("run");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(terminal, "isInteractive", (stub) => stub.returns(false))
      .stdout()
      .command(["mapi", "/broadcasts/b1/send", "-X", "PUT"])
      .catch(/Pass --force/)
      .it("still asks without the spec, judging the path");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) => api.get("/v1/openapi").reply(200, mapiSpec))
      .stdout()
      .command(["mapi", "/commits", "-X", "PUT", "--dry-run"])
      .it("says a commit-all would ask, in a dry run", (ctx) => {
        expect(ctx.stdout).to.contain("Would ask for confirmation");
      });
  });

  describe("given --branch on an endpoint that doesn't take one", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/openapi")
          .reply(200, mapiSpec)
          .put("/v1/tags/beta")
          .query({ branch: "my-branch" })
          .reply(200, {}),
      )
      .stdout()
      .stderr()
      .command([
        "mapi",
        "/tags/beta",
        "-X",
        "PUT",
        "-f",
        "tag[color]=blue",
        "--branch",
        "my-branch",
      ])
      .it("sends a typed branch, with a warning", (ctx) => {
        // oclif wraps warnings at the terminal width, with › (or » on Windows).
        const text = ctx.stderr
          .replace(/\s*[»›]\s*/g, " ")
          .replace(/\s+/g, " ");
        expect(text).to.contain(
          "PUT /v1/tags/{name} doesn't list a branch param in the API spec. Sending the branch anyway.",
        );
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api.get("/v1/tags").query({ branch: "my-branch" }).reply(200, {}),
      )
      .stdout()
      .stderr()
      .command(["mapi", "/tags", "--branch", "my-branch"])
      .it("doesn't load the spec for a GET with a typed branch", (ctx) => {
        // nock has no /v1/openapi reply, so a fetch would show up as a
        // pending-mock or network error.
        expect(ctx.stderr).to.equal("");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/openapi")
          .reply(200, mapiSpec)
          .post("/v1/templates/preview")
          .query({ branch: "my-branch" })
          .reply(200, {}),
      )
      .stdout()
      .stderr()
      .command([
        "mapi",
        "/templates/preview",
        "-f",
        "channel_type=email",
        "--branch",
        "my-branch",
      ])
      .it("sends it quietly where the endpoint takes one", (ctx) => {
        expect(ctx.stderr).not.to.contain("branch");
      });
  });

  describe("given a .knockbranch file with a branch and an environment", () => {
    useBranchFile("prod-branch\nproduction\n");

    // The spec isn't mocked, so it can't load and nothing is dropped for it.
    const dryRun = (...args: string[]) =>
      test
        .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
        .stdout()
        .stderr()
        .command(["mapi", ...args, "--dry-run"]);

    dryRun("/workflows").it("sends both", (ctx) => {
      expect(ctx.stdout).to.contain(
        `GET ${API}/v1/workflows?environment=production&branch=prod-branch\n`,
      );
    });

    dryRun("/workflows", "--environment", "development").it(
      "sends only a typed environment",
      (ctx) => {
        expect(ctx.stdout).to.contain(
          `GET ${API}/v1/workflows?environment=development\n`,
        );
      },
    );

    dryRun("/workflows", "--branch", "dev-branch").it(
      "sends only a typed branch",
      (ctx) => {
        expect(ctx.stdout).to.contain(
          `GET ${API}/v1/workflows?branch=dev-branch\n`,
        );
      },
    );

    dryRun("/workflows", "-p", "environment=development").it(
      "sends neither given an environment param",
      (ctx) => {
        expect(ctx.stdout).to.contain(
          `GET ${API}/v1/workflows?environment=development\n`,
        );
      },
    );

    dryRun("/workflows?branch=dev-branch").it(
      "sends neither given a branch in the path",
      (ctx) => {
        expect(ctx.stdout).to.contain(
          `GET ${API}/v1/workflows?branch=dev-branch\n`,
        );
      },
    );

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/openapi")
          .reply(200, mapiSpec)
          .get("/v1/tags")
          .query({})
          .reply(200, {}),
      )
      .stdout()
      .stderr()
      .command(["mapi", "/tags"])
      .it("sends neither to an endpoint that takes no branch", (ctx) => {
        expect(ctx.stderr).to.contain(
          "Not sending the branch and environment from .knockbranch: GET /v1/tags doesn't take a branch.",
        );
      });
  });

  describe("given a .knockbranch file with only a branch", () => {
    useBranchFile("dev-branch\n");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .stderr()
      .command(["mapi", "/workflows", "--dry-run"])
      .it("sends the branch, and no environment", (ctx) => {
        expect(ctx.stdout).to.contain(
          `GET ${API}/v1/workflows?branch=dev-branch\n`,
        );
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/openapi")
          .reply(200, mapiSpec)
          .get("/v1/tags")
          .query({})
          .reply(200, {}),
      )
      .stdout()
      .stderr()
      .command(["mapi", "/tags"])
      .it("doesn't send it to an endpoint that takes no branch", (ctx) => {
        expect(ctx.stderr).to.contain(
          "Not sending the branch from .knockbranch: GET /v1/tags doesn't take a branch.",
        );
      });
  });

  describe("given commit=true on a write", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(terminal, "isInteractive", (stub) => stub.returns(false))
      .stdout()
      .command([
        "mapi",
        "/workflows/welcome",
        "-X",
        "PUT",
        "-f",
        "workflow[name]=Welcome",
        "-p",
        "commit=true",
      ])
      .catch(/Pass --force/)
      .it("asks first, since the change is committed straight away");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock(API, (api) =>
        api
          .get("/v1/workflows/welcome")
          .query({ commit: "true" })
          .reply(200, {}),
      )
      .stdout()
      .command(["mapi", "/workflows/welcome", "-p", "commit=true"])
      .it("doesn't ask on a GET");
  });

  describe("given --curl", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "secret-token" })
      .stdout()
      .command([
        "mapi",
        "/tags/beta",
        "-X",
        "PUT",
        "-f",
        "tag[description]=It's beta",
        "-H",
        "X-Request-Id: abc",
        "--environment",
        "development",
        "--curl",
      ])
      .it("prints a curl command with a token placeholder", (ctx) => {
        expect(ctx.stdout.trim()).to.equal(
          "curl -X PUT 'https://control.knock.app/v1/tags/beta?environment=development'" +
            ' -H "Authorization: Bearer $KNOCK_SERVICE_TOKEN"' +
            " -H 'X-Request-Id: abc'" +
            " -H 'Content-Type: application/json'" +
            ` --data '{"tag":{"description":"It'\\''s beta"}}'`,
        );
        expect(ctx.stdout).not.to.contain("secret-token");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["mapi", "/tags", "--curl", "--dry-run"])
      .exit(2)
      .it("can't be combined with --dry-run");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["mapi", "/tags", "--curl", "--paginate"])
      .exit(2)
      .it("can't be combined with --paginate");

    test
      .env({ KNOCK_SERVICE_TOKEN: undefined })
      .stdout()
      .command(["mapi", "/tags", "-H", "Cookie: session=abc", "--curl"])
      .it("works without a login and redacts secret headers", (ctx) => {
        expect(ctx.stdout).to.contain("-H 'Cookie: ***'");
        expect(ctx.stdout).not.to.contain("session=abc");
      });
  });

  describe("given no path", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["mapi"])
      .exit(2)
      .it("exits with status 2");
  });
});
