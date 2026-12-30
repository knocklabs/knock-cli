import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { CreatedApiKeyData } from "@/lib/marshal/api-key";

import { expect, test } from "../../support/oclif-test";

const apiKey: CreatedApiKeyData = {
  id: "0b1d6f0e-3f0b-4f0a-9d5c-1f2e3d4c5b6a",
  name: "Backend",
  type: "secret",
  scope: "environment",
  key: "sk_test_full_key",
  obfuscated_key: "sk_test_****_key",
  created_at: "2026-12-28T00:00:00Z",
  updated_at: "2026-12-28T00:00:00Z",
};

const createStub = () => KnockApiV1.prototype.createApiKey as sinon.SinonStub;

describe("commands/api-key/create", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "createApiKey", (stub) =>
      stub.resolves(factory.resp({ status: 201, data: apiKey })),
    )
    .stdout()
    .command([
      "api-key create",
      "--name",
      "Backend",
      "--type",
      "secret",
      "--environment",
      "production",
    ])
    .it("creates the key and prints it once", (ctx) => {
      sinon.assert.calledWith(
        createStub(),
        sinon.match({
          flags: { name: "Backend", type: "secret", environment: "production" },
        }),
      );
      expect(ctx.stdout).to.contain("`Backend` in `production` environment");
      expect(ctx.stdout).to.contain(apiKey.id);
      expect(ctx.stdout).to.contain("Key: sk_test_full_key");
      expect(ctx.stdout).to.contain("Store this key now");
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "createApiKey", (stub) =>
      stub.resolves(factory.resp({ status: 201, data: apiKey })),
    )
    .stdout()
    .command([
      "api-key create",
      "--name",
      "Backend",
      "--type",
      "secret",
      "--json",
    ])
    .it("returns only the response with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout)).to.eql(apiKey);
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token", KNOCK_CONTENT_TYPE: "json" })
    .stub(KnockApiV1.prototype, "createApiKey", (stub) =>
      stub.resolves(factory.resp({ status: 201, data: apiKey })),
    )
    .stdout()
    .command(["api-key create", "--name", "Backend", "--type", "secret"])
    .it("returns the response when JSON is on by env var", (ctx) => {
      expect(JSON.parse(ctx.stdout)).to.eql(apiKey);
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "createApiKey", (stub) =>
      stub.resolves(
        factory.resp({
          status: 403,
          data: { message: "You do not have permission" },
        }),
      ),
    )
    .stdout()
    .command(["api-key create", "--name", "Backend", "--type", "secret"])
    .catch(/You do not have permission/)
    .it("shows the API's error");

  for (const [title, args] of [
    ["no name", ["--type", "secret"]],
    ["no type", ["--name", "Backend"]],
    ["an unknown type", ["--name", "Backend", "--type", "other"]],
    ["a branch", ["--name", "Backend", "--type", "secret", "--branch", "b"]],
  ] as [string, string[]][]) {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "createApiKey", (stub) => stub)
      .command(["api-key create", ...args])
      .exit(2)
      .it(`does not make the request given ${title}`, () => {
        sinon.assert.notCalled(createStub());
      });
  }

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .command(["api-key create", "--name", " ", "--type", "secret"])
    .catch(/Value must not be empty/)
    .it("rejects a blank name");
});
