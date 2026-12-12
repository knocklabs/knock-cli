import { expect, test } from "@oclif/test";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { SchemaData } from "@/lib/marshal/schema";

const schemas: SchemaData[] = [
  {
    item_type: "user",
    item_id: null,
    properties: [
      { key: "email", type: "string", visible: true },
      { key: "name", type: "string", visible: true },
    ],
  },
  {
    item_type: "object",
    item_id: "accounts",
    properties: [{ key: "plan", type: "string", visible: true }],
  },
];

const setupWithListStub = () =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "listSchemas", (stub) =>
      stub.resolves(
        factory.resp({
          data: { entries: schemas, page_info: factory.pageInfo() },
        }),
      ),
    );

describe("commands/schema/list", () => {
  describe("given no flags", () => {
    setupWithListStub()
      .stdout()
      .command(["schema list"])
      .it("calls apiV1 listSchemas without an item type filter", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.listSchemas as sinon.SinonStub,
          sinon.match.any,
          { itemType: undefined, after: undefined },
        );
      });
  });

  describe("given an --item-type flag", () => {
    setupWithListStub()
      .stdout()
      .command(["schema list", "--item-type", "object"])
      .it("filters by item type", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.listSchemas as sinon.SinonStub,
          sinon.match.any,
          { itemType: "object", after: undefined },
        );
      });
  });

  describe("given an invalid --item-type flag", () => {
    setupWithListStub()
      .stdout()
      .command(["schema list", "--item-type", "workflow"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a branch flag", () => {
    setupWithListStub()
      .stdout()
      .command(["schema list", "--branch", "my-feature-branch-123"])
      .it("passes the branch through", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.listSchemas as sinon.SinonStub,
          sinon.match(({ flags }) => flags.branch === "my-feature-branch-123"),
        );
      });
  });

  describe("by default", () => {
    setupWithListStub()
      .stdout()
      .command(["schema list"])
      .it("renders a table with the property counts", (ctx) => {
        expect(ctx.stdout).to.contain("Showing 2 schemas in");
        expect(ctx.stdout).to.match(/user\s+-\s+2/);
        expect(ctx.stdout).to.match(/object\s+accounts\s+1/);
      });
  });

  describe("given a --json flag", () => {
    setupWithListStub()
      .stdout()
      .command(["schema list", "--json"])
      .it("prints the API response as JSON", (ctx) => {
        expect(JSON.parse(ctx.stdout).entries).to.eql(schemas);
      });
  });

  describe("given a paginated response", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "listSchemas", (stub) =>
        stub
          .onFirstCall()
          .resolves(
            factory.resp({
              data: {
                entries: [schemas[0]],
                page_info: factory.pageInfo({ after: "cursor-1" }),
              },
            }),
          )
          .onSecondCall()
          .resolves(
            factory.resp({
              data: { entries: [schemas[1]], page_info: factory.pageInfo() },
            }),
          ),
      )
      .stdout()
      .command(["schema list", "--json"])
      .it("follows page_info.after until the last page", (ctx) => {
        const stub = KnockApiV1.prototype.listSchemas as sinon.SinonStub;
        sinon.assert.calledTwice(stub);
        sinon.assert.calledWith(stub.secondCall, sinon.match.any, {
          itemType: undefined,
          after: "cursor-1",
        });
        expect(JSON.parse(ctx.stdout).entries).to.eql(schemas);
      });
  });
});
