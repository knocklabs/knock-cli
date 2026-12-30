import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 API keys", () => {
  const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("GETs /v1/api_keys with the filters", async () => {
    const scope = nock(API_ORIGIN)
      .get("/v1/api_keys")
      .query({ environment: "staging", type: "public", limit: 5 })
      .reply(200, { entries: [], page_info: {} });

    await apiV1.listApiKeys(
      factory.props({
        flags: { environment: "staging", type: "public", limit: 5 },
      }),
    );

    expect(scope.isDone()).to.equal(true);
  });

  it("POSTs the name and type to /v1/api_keys", async () => {
    const scope = nock(API_ORIGIN)
      .post("/v1/api_keys", { name: "Backend", type: "secret" })
      .query({ environment: "staging" })
      .reply(201, { key: "sk_test_1" });

    const resp = await apiV1.createApiKey(
      factory.props({
        flags: { environment: "staging", name: "Backend", type: "secret" },
      }),
    );

    expect(scope.isDone()).to.equal(true);
    expect(resp.data.key).to.equal("sk_test_1");
  });

  it("DELETEs /v1/api_keys/:id with the id encoded", async () => {
    const scope = nock(API_ORIGIN)
      .delete("/v1/api_keys/a%2Fb%3Fx")
      .query({ environment: "staging" })
      .reply(204);

    const resp = await apiV1.revokeApiKey(
      factory.props({
        args: { id: "a/b?x" },
        flags: { environment: "staging" },
      }),
    );

    expect(scope.isDone()).to.equal(true);
    expect(resp.status).to.equal(204);
  });
});
