import { expect, test } from "@oclif/test";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { SchemaData } from "@/lib/marshal/schema";

const userSchema: SchemaData = {
  item_type: "user",
  item_id: null,
  properties: [
    { key: "email", type: "string", visible: true, description: "Email" },
    { key: "tags", type: "array", item_type: "string", visible: false },
  ],
};

const objectSchema: SchemaData = {
  item_type: "object",
  item_id: "accounts",
  properties: [{ key: "plan", type: "string", visible: true }],
};

const setupWithGetStub = (attrs: Record<string, unknown> = {}) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getSchema", (stub) =>
      stub.resolves(factory.resp(attrs)),
    );

describe("commands/schema/get", () => {
  describe("given no item type arg", () => {
    setupWithGetStub({ data: { schema: userSchema } })
      .stdout()
      .command(["schema get"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a user item type", () => {
    setupWithGetStub({ data: { schema: userSchema } })
      .stdout()
      .command(["schema get", "user", "--environment", "staging"])
      .it("calls apiV1 getSchema and renders the properties", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getSchema as sinon.SinonStub,
          sinon.match(({ flags }) => flags.environment === "staging"),
          "user",
          sinon.match((value) => value === undefined, "undefined"),
        );
        expect(ctx.stdout).to.contain(
          "Showing `user` schema with 2 properties in",
        );
        expect(ctx.stdout).to.match(/email\s+string\s+Yes\s+Email/);
        expect(ctx.stdout).to.match(/tags\s+array<string>\s+No\s+-/);
      });
  });

  describe("given an object item type with a collection", () => {
    setupWithGetStub({ data: { schema: objectSchema } })
      .stdout()
      .command(["schema get", "object", "--collection", "accounts"])
      .it("passes the collection", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getSchema as sinon.SinonStub,
          sinon.match.any,
          "object",
          "accounts",
        );
        expect(ctx.stdout).to.contain("Showing object `accounts` schema");
      });
  });

  describe("given an object item type without a collection", () => {
    setupWithGetStub({ data: { schema: objectSchema } })
      .stdout()
      .command(["schema get", "object"])
      .catch((error) =>
        expect(error.message).to.contain(
          "Flag --collection is required when itemType is `object`",
        ),
      )
      .it("errors without calling the API", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.getSchema as sinon.SinonStub,
        );
      });
  });

  describe("given a collection for a non-object item type", () => {
    setupWithGetStub({ data: { schema: userSchema } })
      .stdout()
      .command(["schema get", "user", "--collection", "accounts"])
      .catch((error) =>
        expect(error.message).to.contain(
          "Flag --collection can only be provided for object schemas",
        ),
      )
      .it("errors without calling the API", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.getSchema as sinon.SinonStub,
        );
      });
  });

  describe("given an invalid item type", () => {
    setupWithGetStub({ data: { schema: userSchema } })
      .stdout()
      .command(["schema get", "workflow"])
      .catch((error) =>
        expect(error.message).to.contain("Invalid item type `workflow`"),
      )
      .it("errors without calling the API", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.getSchema as sinon.SinonStub,
        );
      });
  });

  describe("given a --json flag", () => {
    setupWithGetStub({ data: { schema: userSchema } })
      .stdout()
      .command(["schema get", "user", "--json"])
      .it("prints the schema as JSON", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.eql(userSchema);
      });
  });

  describe("given a 404 response", () => {
    setupWithGetStub({
      status: 404,
      data: { message: "The resource you requested does not exist" },
    })
      .stdout()
      .command(["schema get", "object", "--collection", "missing"])
      .catch((error) =>
        expect(error.message).to.contain(
          "The resource you requested does not exist",
        ),
      )
      .it("shows the API error");
  });

  describe("given a schema with no properties array", () => {
    setupWithGetStub({
      data: {
        schema: { item_type: "object", item_id: "accounts", properties: null },
      },
    })
      .stdout()
      .command(["schema get", "object", "--collection", "accounts"])
      .it("renders an empty schema", (ctx) => {
        expect(ctx.stdout).to.contain("with 0 properties");
      });
  });
});
