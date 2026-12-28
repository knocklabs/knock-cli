import { expect, test } from "@oclif/test";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { failedPreferenceDomain, trackingDomain } from "./fixtures";

const getStub = () => KnockApiV1.prototype.getDomain as sinon.SinonStub;

describe("commands/domain/get", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: trackingDomain })),
    )
    .stdout()
    .command(["domain get", "links.example.com"])
    .it("shows the domain and its whole DNS records", (ctx) => {
      sinon.assert.calledWith(
        getStub(),
        sinon.match({ args: { hostname: "links.example.com" } }),
      );
      expect(ctx.stdout).to.contain("Showing domain `links.example.com`");
      expect(ctx.stdout).to.contain("development, production");
      expect(ctx.stdout).to.contain("longlink, tracking_pixel");
      expect(ctx.stdout).to.contain(
        "a-very-long-cname-target-that-should-never-be-cut-off.knock.app",
      );
      expect(ctx.stdout).to.not.contain("Verification failed");
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: failedPreferenceDomain })),
    )
    .stdout()
    .command(["domain get", "preferences.example.com"])
    .it("leads with why verification failed", (ctx) => {
      expect(ctx.stdout).to.contain(
        "Verification failed: The CNAME record wasn't found.",
      );
      expect(ctx.stdout).to.not.contain("Link types");
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: trackingDomain })),
    )
    .stdout()
    .command(["domain get", "links.example.com", "--json"])
    .it("returns the domain with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout)).to.eql(trackingDomain);
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(
        factory.resp({
          status: 404,
          statusText: "Not Found",
          data: { code: "resource_missing", message: "Domain not found" },
        }),
      ),
    )
    .stdout()
    .command(["domain get", "missing.example.com"])
    .catch((error) => expect(error.message).to.contain("Domain not found"))
    .it("shows the API's error for an unknown domain");

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(
        factory.resp({
          status: 403,
          statusText: "Forbidden",
          data: { message: "You do not have permission" },
        }),
      ),
    )
    .stdout()
    .command(["domain get", "links.example.com"])
    .catch((error) =>
      expect(error.message).to.contain("Domains scope set to Read or Manage"),
    )
    .it("says which scope a forbidden token needs");
});
