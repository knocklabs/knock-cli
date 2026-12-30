import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 broadcast key encoding", () => {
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

  for (const [method, path] of [
    ["getBroadcast", "/v1/broadcasts/a%2Fcancel%3Fx"],
    ["sendBroadcast", "/v1/broadcasts/a%2Fcancel%3Fx/send"],
    ["runBroadcast", "/v1/broadcasts/a%2Fcancel%3Fx/run"],
  ] as const) {
    it(`encodes the key in ${method}`, async () => {
      const interceptor =
        method === "getBroadcast"
          ? nock(API_ORIGIN).get(path)
          : nock(API_ORIGIN).put(path);
      const scope = interceptor
        .query(true)
        .reply(200, { broadcast: { key: "a/cancel?x" } });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1[method](
        factory.props({
          args: { broadcastKey: "a/cancel?x" },
          flags: { environment: "development", recipient: "user-1" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  }
});
