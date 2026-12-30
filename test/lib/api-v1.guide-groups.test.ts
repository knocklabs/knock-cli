import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 guide groups", () => {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  describe("listGuideGroups", () => {
    it("GETs /v1/guide_groups with environment and branch", async () => {
      const scope = nock(API_ORIGIN)
        .get("/v1/guide_groups")
        .query({ environment: "development", branch: "feature-branch" })
        .reply(200, {
          entries: [factory.guideGroup()],
          page_info: { after: null, before: null, page_size: 1 },
        });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const resp = await apiV1.listGuideGroups(
        factory.props({
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
      expect(resp.data.entries[0].key).to.equal("default");
    });

    it("sends no environment when the flag is omitted", async () => {
      const scope = nock(API_ORIGIN)
        .get("/v1/guide_groups")
        .query({})
        .reply(200, {
          entries: [],
          page_info: { after: null, before: null, page_size: 0 },
        });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.listGuideGroups(factory.props({ flags: {} }));

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("getGuideGroup", () => {
    it("GETs /v1/guide_groups/:key with environment", async () => {
      const scope = nock(API_ORIGIN)
        .get("/v1/guide_groups/default")
        .query({ environment: "staging" })
        .reply(200, factory.guideGroup());

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.getGuideGroup(
        factory.props({
          args: { guideGroupKey: "default" },
          flags: { environment: "staging" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });

    it("encodes the key in the path", async () => {
      const scope = nock(API_ORIGIN)
        .get("/v1/guide_groups/a%2Fb")
        .query({ environment: "development" })
        .reply(404, { code: "resource_missing" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const resp = await apiV1.getGuideGroup(
        factory.props({
          args: { guideGroupKey: "a/b" },
          flags: { environment: "development" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
      expect(resp.status).to.equal(404);
    });
  });

  describe("updateGuideGroup", () => {
    it("PUTs the wrapped guide group to /v1/guide_groups/:key", async () => {
      const guideGroup = {
        display_interval: null,
        display_sequence: { unthrottled: [], throttled: ["a", "b"] },
      };

      const scope = nock(API_ORIGIN)
        .put("/v1/guide_groups/default", { guide_group: guideGroup })
        .query({ environment: "development", branch: "feature-branch" })
        .reply(200, { guide_group: factory.guideGroup() });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.updateGuideGroup(
        factory.props({
          flags: { environment: "development", branch: "feature-branch" },
        }),
        "default",
        guideGroup,
      );

      expect(scope.isDone()).to.equal(true);
    });
  });
});
