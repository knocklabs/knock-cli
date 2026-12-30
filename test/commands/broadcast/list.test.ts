import { isEqual } from "lodash";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { test } from "../../support/oclif-test";

describe("commands/broadcast/list", () => {
  describe("given no flags", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "listBroadcasts", (stub) =>
        stub.resolves(
          factory.resp({
            data: factory.paginatedResp([factory.broadcast()]),
          }),
        ),
      )
      .stdout()
      .command(["broadcast list"])
      .it("calls apiV1 listBroadcasts with correct params", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.listBroadcasts as any,
          sinon.match(
            ({ flags }) =>
              flags.environment === undefined &&
              isEqual(flags["service-token"], "valid-token"),
          ),
        );
      });
  });
});
