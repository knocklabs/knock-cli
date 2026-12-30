import enquirer from "enquirer";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { ApiKeyData } from "@/lib/marshal/api-key";

import { expect, test } from "../../support/oclif-test";

const apiKey: ApiKeyData = {
  id: "0b1d6f0e-3f0b-4f0a-9d5c-1f2e3d4c5b6a",
  name: "Backend",
  type: "secret",
  scope: "environment",
  obfuscated_key: "sk_test_****1234",
  created_at: "2026-12-28T00:00:00Z",
  updated_at: "2026-12-28T00:00:00Z",
};

const listResp = (pageInfo = {}) =>
  factory.resp({
    data: { entries: [apiKey], page_info: factory.pageInfo(pageInfo) },
  });

const listStub = () => KnockApiV1.prototype.listApiKeys as sinon.SinonStub;

describe("commands/api-key/list", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "listApiKeys", (stub) =>
      stub.resolves(listResp()),
    )
    .stdout()
    .command([
      "api-key list",
      "--environment",
      "staging",
      "--type",
      "secret",
      "--limit",
      "5",
    ])
    .it("lists the keys in the environment", (ctx) => {
      sinon.assert.calledWith(
        listStub(),
        sinon.match({
          flags: { environment: "staging", type: "secret", limit: 5 },
        }),
      );
      expect(ctx.stdout).to.contain("Showing 1 API key in `staging`");
      expect(ctx.stdout).to.contain(apiKey.id);
      expect(ctx.stdout).to.contain("sk_test_****1234");
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "listApiKeys", (stub) =>
      stub.resolves(listResp()),
    )
    .stdout()
    .command(["api-key list", "--json"])
    .it("returns the response with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout).entries).to.eql([apiKey]);
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "listApiKeys", (stub) =>
      stub
        .onFirstCall()
        .resolves(listResp({ after: "next-cursor" }))
        .onSecondCall()
        .resolves(listResp()),
    )
    .stub(enquirer.prototype, "prompt", (stub) => stub.resolves({ input: "n" }))
    .stdout()
    .command(["api-key list"])
    .it("fetches the next page", () => {
      sinon.assert.calledTwice(listStub());
      sinon.assert.calledWith(
        listStub().secondCall,
        sinon.match({ flags: { after: "next-cursor" } }),
      );
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .command(["api-key list", "--type", "other"])
    .exit(2)
    .it("rejects an unknown type");
});
