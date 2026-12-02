import * as path from "node:path";

import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import enquirer from "enquirer";
import * as fs from "fs-extra";
import nock from "nock";
import * as sinon from "sinon";

import { sandboxDir } from "@/lib/helpers/const";
import { terminal } from "@/lib/helpers/ux";

const API = "https://control.knock.app";

describe("commands/mapi", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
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
      .command(["mapi", "/v1/tags"])
      .it(
        "accepts a leading /v1 and prints compact JSON off a terminal",
        (ctx) => {
          expect(ctx.stdout).to.equal('{"entries":[]}\n');
        },
      );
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

  describe("given an API origin with a path prefix", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .nock("https://proxy.local", (api) =>
        api.get("/knock/v1/tags").reply(200, { entries: [] }),
      )
      .stdout()
      .command(["mapi", "/tags", "--api-origin", "https://proxy.local/knock"])
      .it("sends the request under the prefix");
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

  describe("given no path", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["mapi"])
      .exit(2)
      .it("exits with status 2");
  });
});
