import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 revertCommit", () => {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("PUTs /v1/commits/:id/revert with environment and branch", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/commits/3e4b8a9a-1f2c-4d5e-8f90-123456789abc/revert", {})
      .query({ environment: "development", branch: "feature-branch" })
      .reply(200, { commit: { id: "new-commit-id" } });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    const resp = await apiV1.revertCommit(
      factory.props({
        args: { id: "3e4b8a9a-1f2c-4d5e-8f90-123456789abc" },
        flags: { environment: "development", branch: "feature-branch" },
      }),
    );

    expect(scope.isDone()).to.equal(true);
    expect(resp.data.commit?.id).to.equal("new-commit-id");
  });

  it("encodes the commit id in the path", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/commits/a%2Fb%3Fc/revert", {})
      .query({ environment: "development" })
      .reply(200, { commit: { id: "new-commit-id" } });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    await apiV1.revertCommit(
      factory.props({
        args: { id: "a/b?c" },
        flags: { environment: "development" },
      }),
    );

    expect(scope.isDone()).to.equal(true);
  });
});
