import { isEqual } from "lodash";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect, test } from "../../support/oclif-test";

const whoami = {
  account_name: "Collab.io",
  account_slug: "collab-io",
  service_token_name: "My cool token",
};

describe("commands/guide/list-groups", () => {
  const emptyList = {
    entries: [],
    page_info: { after: null, before: null, page_size: 0 },
  };

  describe("given no flags", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "listGuideGroups", (stub) =>
        stub.resolves(
          factory.resp({
            data: {
              entries: [factory.guideGroup()],
              page_info: { after: null, before: null, page_size: 1 },
            },
          }),
        ),
      )
      .stdout()
      .command(["guide list-groups"])
      .it("calls apiV1 listGuideGroups and renders the group", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.listGuideGroups as any,
          sinon.match(({ flags }) =>
            isEqual(flags, { "service-token": "valid-token" }),
          ),
        );
        expect(ctx.stdout).to.contain(
          "Showing 1 guide group in account default environment",
        );
        expect(ctx.stdout).to.contain("default");
        expect(ctx.stdout).to.contain("1 hour");
        expect(ctx.stdout).to.contain("3 (1 unthrottled)");
      });
  });

  describe("given environment and branch flags", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "listGuideGroups", (stub) =>
        stub.resolves(factory.resp({ data: emptyList })),
      )
      .stdout()
      .command([
        "guide list-groups",
        "--environment",
        "development",
        "--branch",
        "my-branch",
      ])
      .it("passes the flags and explains an empty list", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.listGuideGroups as any,
          sinon.match(({ flags }) =>
            isEqual(flags, {
              "service-token": "valid-token",
              environment: "development",
              branch: "my-branch",
            }),
          ),
        );
        expect(ctx.stdout).to.contain("No guide groups found");
      });
  });

  describe("given the --json flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "listGuideGroups", (stub) =>
        stub.resolves(factory.resp({ data: emptyList })),
      )
      .stdout()
      .command(["guide list-groups", "--json"])
      .it("prints the response as JSON", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal(emptyList);
      });
  });
});
