import { Config } from "@oclif/core";
import { expect } from "@oclif/test";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 cancelBroadcast", () => {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("PUTs /v1/broadcasts/:key/cancel with environment and branch", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/broadcasts/spring-sale/cancel", {})
      .query({ environment: "development", branch: "feature-branch" })
      .reply(200, { broadcast: { key: "spring-sale", status: "draft" } });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    const resp = await apiV1.cancelBroadcast(
      factory.props({
        args: { broadcastKey: "spring-sale" },
        flags: { environment: "development", branch: "feature-branch" },
      }),
    );

    expect(scope.isDone()).to.equal(true);
    expect(resp.data.broadcast?.status).to.equal("draft");
  });

  it("encodes the key so the request can't reach another endpoint", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/broadcasts/a%2Fsend%3Fx/cancel", {})
      .query({ environment: "development" })
      .reply(200, { broadcast: { key: "a/send?x" } });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    await apiV1.cancelBroadcast(
      factory.props({
        args: { broadcastKey: "a/send?x" },
        flags: { environment: "development" },
      }),
    );

    expect(scope.isDone()).to.equal(true);
  });
});
