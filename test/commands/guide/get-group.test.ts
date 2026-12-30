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

describe("commands/guide/get-group", () => {
  describe("given no guide group key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["guide get-group"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a guide group key and flags", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
        stub.resolves(factory.resp({ data: factory.guideGroup() })),
      )
      .stdout()
      .command(["guide get-group", "default", "--environment", "staging"])
      .it("calls apiV1 getGuideGroup and renders the sequence", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getGuideGroup as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, { guideGroupKey: "default" }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                environment: "staging",
              }),
          ),
        );
        expect(ctx.stdout).to.contain(
          "Showing guide group `default` in `staging` environment",
        );
        expect(ctx.stdout).to.contain("1. welcome-modal");
        expect(ctx.stdout).to.contain("2. changelog-banner");
        expect(ctx.stdout).to.contain("https://app.example.com/preview");
      });
  });

  describe("given a group with no display interval", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
        stub.resolves(
          factory.resp({
            data: factory.guideGroup({
              display_interval: null,
              preview_url: null,
              display_sequence: { unthrottled: [], throttled: [] },
            }),
          }),
        ),
      )
      .stdout()
      .command(["guide get-group", "default"])
      .it("renders placeholders", (ctx) => {
        expect(ctx.stdout).to.contain("No wait");
      });
  });

  describe("given the API returns an error", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            statusText: "Not found",
            data: {
              code: "resource_missing",
              message: "The resource you requested does not exist",
              status: 404,
              type: "api_error",
            },
          }),
        ),
      )
      .stdout()
      .command(["guide get-group", "other"])
      .catch((error) =>
        expect(error.message).to.contain(
          "The resource you requested does not exist",
        ),
      )
      .it("throws an error");
  });
});
