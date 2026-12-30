import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 archive, unarchive and discard", () => {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  describe("archiveWorkflow", () => {
    it("DELETEs /v1/workflows/new-comment with environment only", async () => {
      const scope = nock(API_ORIGIN)
        .delete("/v1/workflows/new-comment")
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.archiveWorkflow(
        factory.props({
          args: { workflowKey: "new-comment" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("unarchiveWorkflow", () => {
    it("PUTs /v1/workflows/new-comment/unarchive with environment only", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/workflows/new-comment/unarchive", {})
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.unarchiveWorkflow(
        factory.props({
          args: { workflowKey: "new-comment" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("discardWorkflow", () => {
    it("PUTs /v1/workflows/new-comment/discard with environment and branch", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/workflows/new-comment/discard", {})
        .query({ environment: "development", branch: "feature-branch" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.discardWorkflow(
        factory.props({
          args: { workflowKey: "new-comment" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("archivePartial", () => {
    it("DELETEs /v1/partials/footer with environment only", async () => {
      const scope = nock(API_ORIGIN)
        .delete("/v1/partials/footer")
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.archivePartial(
        factory.props({
          args: { partialKey: "footer" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("unarchivePartial", () => {
    it("PUTs /v1/partials/footer/unarchive with environment only", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/partials/footer/unarchive", {})
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.unarchivePartial(
        factory.props({
          args: { partialKey: "footer" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("discardPartial", () => {
    it("PUTs /v1/partials/footer/discard with environment and branch", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/partials/footer/discard", {})
        .query({ environment: "development", branch: "feature-branch" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.discardPartial(
        factory.props({
          args: { partialKey: "footer" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("archiveGuide", () => {
    it("DELETEs /v1/guides/welcome-banner with environment only", async () => {
      const scope = nock(API_ORIGIN)
        .delete("/v1/guides/welcome-banner")
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.archiveGuide(
        factory.props({
          args: { guideKey: "welcome-banner" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("unarchiveGuide", () => {
    it("PUTs /v1/guides/welcome-banner/unarchive with environment only", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/guides/welcome-banner/unarchive", {})
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.unarchiveGuide(
        factory.props({
          args: { guideKey: "welcome-banner" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("discardGuide", () => {
    it("PUTs /v1/guides/welcome-banner/discard with environment and branch", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/guides/welcome-banner/discard", {})
        .query({ environment: "development", branch: "feature-branch" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.discardGuide(
        factory.props({
          args: { guideKey: "welcome-banner" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("archiveBroadcast", () => {
    it("DELETEs /v1/broadcasts/spring-sale with environment and branch", async () => {
      const scope = nock(API_ORIGIN)
        .delete("/v1/broadcasts/spring-sale")
        .query({ environment: "development", branch: "feature-branch" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.archiveBroadcast(
        factory.props({
          args: { broadcastKey: "spring-sale" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("unarchiveBroadcast", () => {
    it("PUTs /v1/broadcasts/spring-sale/unarchive with environment and branch", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/broadcasts/spring-sale/unarchive", {})
        .query({ environment: "development", branch: "feature-branch" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.unarchiveBroadcast(
        factory.props({
          args: { broadcastKey: "spring-sale" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("unarchiveReusableRequest", () => {
    it("PUTs /v1/reusable_requests/fetch-user/unarchive with environment only", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/reusable_requests/fetch-user/unarchive", {})
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.unarchiveReusableRequest(
        factory.props({
          args: { reusableRequestKey: "fetch-user" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("discardReusableRequest", () => {
    it("PUTs /v1/reusable_requests/fetch-user/discard with environment and branch", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/reusable_requests/fetch-user/discard", {})
        .query({ environment: "development", branch: "feature-branch" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.discardReusableRequest(
        factory.props({
          args: { reusableRequestKey: "fetch-user" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("discardAudience", () => {
    it("PUTs /v1/audiences/vip-users/discard with environment only", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/audiences/vip-users/discard", {})
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.discardAudience(
        factory.props({
          args: { audienceKey: "vip-users" },
          flags: { environment: "development", branch: "feature-branch" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });

  describe("given a key with path characters", () => {
    it("encodes the key so the request can't reach another endpoint", async () => {
      const scope = nock(API_ORIGIN)
        .delete("/v1/workflows/..%2Fpartials%2Ffoo")
        .query({ environment: "development" })
        .reply(200, { result: "success" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      await apiV1.archiveWorkflow(
        factory.props({
          args: { workflowKey: "../partials/foo" },
          flags: { environment: "development" },
        }),
      );

      expect(scope.isDone()).to.equal(true);
    });
  });
});
