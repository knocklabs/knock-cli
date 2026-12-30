import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect, test } from "../../support/oclif-test";
import { trackingDomain } from "./fixtures";

const notFound = () =>
  factory.resp({
    status: 404,
    statusText: "Not Found",
    data: { code: "resource_missing", message: "The resource was not found" },
  });

const newDomain = {
  ...trackingDomain,
  status: "not_started",
  environments: [],
};

const upsertStub = () => KnockApiV1.prototype.upsertDomain as sinon.SinonStub;

describe("commands/domain/create", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(notFound()),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(factory.resp({ data: { domain: newDomain } })),
    )
    .stdout()
    .command([
      "domain create",
      "links.example.com",
      "--type",
      "tracking_link",
      "--link-type",
      "longlink",
      "--link-type",
      "tracking_pixel",
      "--link-type",
      "longlink",
    ])
    .it("creates the domain and prints its DNS records", (ctx) => {
      sinon.assert.calledWith(upsertStub(), "links.example.com", {
        type: "tracking_link",
        link_types: ["longlink", "tracking_pixel"],
      });
      expect(ctx.stdout).to.contain("Created domain `links.example.com`");
      expect(ctx.stdout).to.contain(
        "a-very-long-cname-target-that-should-never-be-cut-off.knock.app",
      );
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(notFound()),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(factory.resp({ data: { domain: newDomain } })),
    )
    .stdout()
    .command([
      "domain create",
      "preferences.example.com",
      "--type",
      "preference_center",
      "--json",
    ])
    .it("sends only the type and returns the domain with --json", (ctx) => {
      sinon.assert.calledWith(upsertStub(), "preferences.example.com", {
        type: "preference_center",
      });
      expect(JSON.parse(ctx.stdout)).to.eql(newDomain);
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: trackingDomain })),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) => stub.resolves())
    .stdout()
    .command(["domain create", "LINKS.example.com", "--type", "tracking_link"])
    .catch((error) =>
      expect(error.message).to.contain(
        "Domain `links.example.com` already exists",
      ),
    )
    .it("refuses a hostname that's taken", () => {
      sinon.assert.notCalled(upsertStub());
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(notFound()),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(
        factory.resp({
          status: 422,
          statusText: "Unprocessable Entity",
          data: {
            message: "Invalid params",
            errors: [{ field: "domain", message: "is already in use" }],
          },
        }),
      ),
    )
    .stdout()
    .command(["domain create", "links.example.com", "--type", "tracking_link"])
    .catch((error) => expect(error.message).to.contain("is already in use"))
    .it("shows the API's field errors");

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(notFound()),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) => stub.resolves())
    .stdout()
    .command([
      "domain create",
      "preferences.example.com",
      "--type",
      "preference_center",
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
    .command(["domain create", "links.example.com"])
    .exit(2)
    .it("requires a type");

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(notFound()),
    )
    .stub(KnockApiV1.prototype, "upsertDomain", (stub) =>
      stub.resolves(factory.resp({ data: { domain: newDomain } })),
    )
    .stdout()
    .command([
      "domain create",
      "--type",
      "tracking_link",
      "--link-type",
      "longlink",
      "links.example.com",
    ])
    .it("takes the hostname after a repeatable flag", () => {
      sinon.assert.calledWith(upsertStub(), "links.example.com", {
        type: "tracking_link",
        link_types: ["longlink"],
      });
    });

  for (const hostname of ["", "  "]) {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "getDomain", (stub) => stub.resolves())
      .command(["domain create", hostname, "--type", "tracking_link"])
      .catch(/Value must not be empty/)
      .it(`does not make a request given "${hostname}" as the hostname`, () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.getDomain as sinon.SinonStub,
        );
      });
  }
});
