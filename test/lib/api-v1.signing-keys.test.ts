import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 signing keys", () => {
  const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("GETs /v1/signing_keys", async () => {
    const scope = nock(API_ORIGIN)
      .get("/v1/signing_keys")
      .query({ environment: "staging", limit: 5 })
      .reply(200, { entries: [], page_info: {} });

    await apiV1.listSigningKeys(
      factory.props({ flags: { environment: "staging", limit: 5 } }),
    );

    expect(scope.isDone()).to.equal(true);
  });

  // The API generates a key when there's no public key, and rejects a null or blank one.
  for (const [title, publicKey, body] of [
    ["no public key", undefined, {}],
    ["a public key", "pem", { public_key: "pem" }],
    ["a blank public key", "", { public_key: "" }],
  ] as [string, string | undefined, Record<string, string>][]) {
    it(`POSTs /v1/signing_keys with ${title}`, async () => {
      const scope = nock(API_ORIGIN)
        .post("/v1/signing_keys", body)
        .query({ environment: "staging" })
        .reply(201, { id: "key-id" });

      await apiV1.createSigningKey(
        factory.props({ flags: { environment: "staging" } }),
        publicKey,
      );

      expect(scope.isDone()).to.equal(true);
    });
  }
});
