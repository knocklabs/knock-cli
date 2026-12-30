import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import { mapiSpec } from "@/../test/support/mapi-spec";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 mapi", () => {
  beforeEach(() => nock.disableNetConnect());

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  describe("mapiRequest", () => {
    it("keeps query keys as given, repeating arrays", async () => {
      const scope = nock(API_ORIGIN)
        .put("/v1/tags/beta", { tag: { color: "blue" } })
        .query({ "ids[]": ["a", "b"], environment: "development" })
        .matchHeader("x-request-id", "abc")
        .reply(200, { ok: true });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const resp = await apiV1.mapiRequest({
        method: "PUT",
        subpath: "/tags/beta",
        params: { "ids[]": ["a", "b"], environment: "development" },
        data: { tag: { color: "blue" } },
        headers: { "X-Request-Id": "abc" },
      });

      expect(resp.status).to.equal(200);
      expect(scope.isDone()).to.equal(true);
    });

    it("resolves error responses instead of throwing", async () => {
      nock(API_ORIGIN).get("/v1/tags").reply(500, { message: "boom" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const resp = await apiV1.mapiRequest({ method: "GET", subpath: "/tags" });

      expect(resp.status).to.equal(500);
      expect(resp.data).to.deep.equal({ message: "boom" });
    });
  });

  describe("getOpenApiSpec", () => {
    it("GETs /v1/openapi without a token", async () => {
      nock(API_ORIGIN)
        .get("/v1/openapi")
        .matchHeader("authorization", (v) => v === undefined)
        .reply(200, mapiSpec);

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      expect(await apiV1.getOpenApiSpec()).to.deep.equal(mapiSpec);
    });

    it("keeps a path prefix in the API origin", async () => {
      nock("https://gw.example.com")
        .get("/knock/v1/openapi")
        .reply(200, mapiSpec);

      const apiV1 = new KnockApiV1(
        factory.sessionContext({ apiOrigin: "https://gw.example.com/knock" }),
        dummyConfig,
      );
      expect(await apiV1.getOpenApiSpec()).to.deep.equal(mapiSpec);
    });

    it("rejects a non-200 or non-OpenAPI response", async () => {
      nock(API_ORIGIN).get("/v1/openapi").reply(404, {});
      nock(API_ORIGIN).get("/v1/openapi").reply(200, { hello: "world" });

      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const errors: string[] = [];
      for (let i = 0; i < 2; i++) {
        try {
          // eslint-disable-next-line no-await-in-loop
          await apiV1.getOpenApiSpec();
        } catch (error) {
          errors.push((error as Error).message);
        }
      }

      expect(errors).to.deep.equal([
        "GET /v1/openapi returned 404",
        "GET /v1/openapi didn't return an OpenAPI document",
      ]);
    });
  });
});
