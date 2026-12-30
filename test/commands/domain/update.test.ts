import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect, test } from "../../support/oclif-test";
import { failedPreferenceDomain, trackingDomain } from "./fixtures";

const upsertStub = () => KnockApiV1.prototype.upsertDomain as sinon.SinonStub;

describe("commands/domain/update", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: trackingDomain })),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(factory.resp({ data: { domain: trackingDomain } })),
    )
    .stdout()
    .command([
      "domain update",
      "LINKS.example.com",
      "--active-in",
      "development",
      "--active-in",
      "production",
      "--link-type",
      "shortlink",
    ])
    .it("replaces the environments and link types", (ctx) => {
      sinon.assert.calledWith(upsertStub(), "links.example.com", {
        environments: ["development", "production"],
        link_types: ["shortlink"],
      });
      expect(ctx.stdout).to.contain("Updated domain `links.example.com`");
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: trackingDomain })),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(factory.resp({ data: { domain: trackingDomain } })),
    )
    .stdout()
    .command(["domain update", "links.example.com", "--active-in", "none"])
    .it("clears the environments with none", () => {
      sinon.assert.calledWith(upsertStub(), "links.example.com", {
        environments: [],
      });
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: failedPreferenceDomain })),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(
        factory.resp({
          status: 422,
          statusText: "Unprocessable Entity",
          data: {
            code: "domain_not_verified",
            message:
              "Domain must be verified before its environments or link types can change",
          },
        }),
      ),
    )
    .stdout()
    .command([
      "domain update",
      "preferences.example.com",
      "--active-in",
      "production",
    ])
    .catch((error) => {
      expect(error.message).to.contain("must be verified");
      expect(error.message).to.contain(
        "knock domain verify preferences.example.com",
      );
    })
    .it("says to verify an unverified domain first");

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(
        factory.resp({
          status: 404,
          statusText: "Not Found",
          data: { message: "The resource was not found" },
        }),
      ),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) => stub.resolves())
    .stdout()
    .command(["domain update", "typo.example.com", "--active-in", "production"])
    .catch((error) =>
      expect(error.message).to.contain("No domain `typo.example.com`"),
    )
    .it("refuses a domain that doesn't exist", () => {
      sinon.assert.notCalled(upsertStub());
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: failedPreferenceDomain })),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) => stub.resolves())
    .stdout()
    .command([
      "domain update",
      "preferences.example.com",
      "--link-type",
      "longlink",
    ])
    .catch((error) =>
      expect(error.message).to.contain("only applies to tracking link domains"),
    )
    .it("refuses link types on other domains", () => {
      sinon.assert.notCalled(upsertStub());
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .command([
      "domain update",
      "links.example.com",
      "--active-in",
      "none",
      "--active-in",
      "production",
    ])
    .catch((error) => expect(error.message).to.contain("can't be combined"))
    .it("refuses none with other environments");

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .command(["domain update", "links.example.com"])
    .catch((error) => expect(error.message).to.contain("Nothing to change"))
    .it("refuses an update with nothing to change");

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: trackingDomain })),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(
        factory.resp({
          status: 403,
          statusText: "Forbidden",
          data: { message: "You do not have permission" },
        }),
      ),
    )
    .stdout()
    .command(["domain update", "links.example.com", "--active-in", "none"])
    .catch((error) => {
      expect(error.message).to.contain("Domains scope set to Manage");
      expect(error.message).to.not.contain("Read or Manage");
    })
    .it("says a read-only token can't change domains");

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: trackingDomain })),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(factory.resp({ data: { domain: trackingDomain } })),
    )
    .stdout()
    .command(["domain update", "--link-type", "none", "links.example.com"])
    .it("clears the link types with none", () => {
      sinon.assert.calledWith(upsertStub(), "links.example.com", {
        link_types: [],
      });
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) => stub.resolves())
    .command([
      "domain update",
      "links.example.com",
      "--link-type",
      "none",
      "--link-type",
      "longlink",
    ])
    .catch(/--link-type none can't be combined/)
    .it("refuses none with other link types");

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: trackingDomain })),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(factory.resp({ data: { domain: trackingDomain } })),
    )
    .stdout()
    .command([
      "domain update",
      "--active-in",
      "production",
      "links.example.com",
    ])
    .it("takes the hostname after a repeatable flag", () => {
      sinon.assert.calledWith(upsertStub(), "links.example.com", {
        environments: ["production"],
      });
    });

  for (const data of ["", "<html>Forbidden</html>"]) {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDomain", (stub) =>
        stub.resolves(factory.resp({ status: 403, data })),
      )
      .stdout()
      .command(["domain update", "links.example.com", "--active-in", "none"])
      .catch((error) => {
        expect(error.message).to.contain("Request failed (HTTP 403)");
        expect(error.message).to.not.contain("undefined");
        expect(error.message).to.contain("Domains scope set to Manage");
      })
      .it(`gives the status when a 403 has the body "${data}"`);
  }

  for (const hostname of ["", "  "]) {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDomain", (stub) => stub.resolves())
      .command(["domain update", hostname, "--active-in", "none"])
      .catch(/Value must not be empty/)
      .it(`does not make a request given "${hostname}" as the hostname`, () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.getDomain as sinon.SinonStub,
        );
      });
  }
});
