import { Config } from "@oclif/core";
import { expect } from "@oclif/test";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { SchemaData } from "@/lib/marshal/schema";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

const objectSchema: SchemaData = {
  item_type: "object",
  item_id: "accounts",
  properties: [{ key: "plan", type: "string" }],
};

describe("lib/api-v1 schemas", () => {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  const props = factory.props({
    flags: { environment: "development", branch: "feature-branch" },
  });

  it("getSchema sends the object collection as `collection`", async () => {
    const scope = nock(API_ORIGIN)
      .get("/v1/schemas/object")
      .query({
        environment: "development",
        branch: "feature-branch",
        collection: "accounts",
      })
      .reply(200, { schema: objectSchema });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    await apiV1.getSchema(props, "object", "accounts");

    expect(scope.isDone()).to.equal(true);
  });

  it("upsertSchema sends the object collection as `collection`", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/schemas/object", { schema: objectSchema })
      .query({
        environment: "development",
        branch: "feature-branch",
        collection: "accounts",
      })
      .reply(200, { schema: objectSchema });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    await apiV1.upsertSchema(props, "object", objectSchema, "accounts");

    expect(scope.isDone()).to.equal(true);
  });

  it("validateSchema PUTs the schema to /validate", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/schemas/object/validate", { schema: objectSchema })
      .query({
        environment: "development",
        branch: "feature-branch",
        collection: "accounts",
      })
      .reply(200, { valid: true, required_permissions: [] });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    const resp = await apiV1.validateSchema(
      props,
      "object",
      objectSchema,
      "accounts",
    );

    expect(scope.isDone()).to.equal(true);
    expect(resp.data).to.eql({ valid: true, required_permissions: [] });
  });

  it("listSchemas sends the item type filter", async () => {
    const scope = nock(API_ORIGIN)
      .get("/v1/schemas")
      .query({
        environment: "development",
        branch: "feature-branch",
        item_type: "user",
      })
      .reply(200, { entries: [], page_info: {} });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    await apiV1.listSchemas(props, { itemType: "user" });

    expect(scope.isDone()).to.equal(true);
  });
});
