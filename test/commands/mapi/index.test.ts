import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import enquirer from "enquirer";
import nock from "nock";
import * as sinon from "sinon";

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
      .command(["mapi", "/tags/beta", "-X", "PUT"])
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
