import { expect, test } from "@oclif/test";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import { MAX_POLL_FAILURES } from "@/commands/domain/verify";
import KnockApiV1 from "@/lib/api-v1";
import { pollTimer } from "@/lib/marshal/domain";

import { failedPreferenceDomain, trackingDomain } from "./fixtures";

const pending = { ...trackingDomain, status: "pending", environments: [] };
const failed = { ...failedPreferenceDomain, domain: "links.example.com" };

const verifyResp = (domain: unknown) => factory.resp({ data: { domain } });
const errorResp = (status: number) =>
  factory.resp({ status, data: { message: "Request failed" } });
const getStub = () => KnockApiV1.prototype.getDomain as sinon.SinonStub;
const sleepStub = () => pollTimer.sleep as sinon.SinonStub;

describe("commands/domain/verify", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(verifyResp(pending)),
    )
    .stub(KnockApiV1.prototype, "getDomain", (stub) => stub.resolves())
    .stdout()
    .command(["domain verify", "links.example.com"])
    .it("starts the check and returns without waiting", (ctx) => {
      sinon.assert.notCalled(getStub());
      expect(ctx.stdout).to.contain(
        "Checking the DNS records of `links.example.com`",
      );
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(verifyResp(pending)),
    )
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub
        .onFirstCall()
        .resolves(factory.resp({ data: pending }))
        .onSecondCall()
        .resolves(factory.resp({ data: trackingDomain })),
    )
    .stub(pollTimer, "sleep", (stub) => stub.resolves())
    .stdout()
    .command(["domain verify", "links.example.com", "--wait"])
    .it("polls until the domain is verified", (ctx) => {
      sinon.assert.calledTwice(getStub());
      sinon.assert.alwaysCalledWithExactly(sleepStub(), 10_000);
      expect(ctx.stdout).to.contain("Domain `links.example.com` is verified");
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(verifyResp(pending)),
    )
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: failed })),
    )
    .stub(pollTimer, "sleep", (stub) => stub.resolves())
    .stdout()
    .stderr()
    .command(["domain verify", "links.example.com", "--wait"])
    .catch((error) => {
      expect(error.message).to.contain("Verifying `links.example.com` failed.");
      expect(error.message).to.contain("The CNAME record wasn't found.");
      // The records are printed apart from the error, which oclif wraps.
      expect(error.message).to.not.contain("CNAME preferences.example.com");
    })
    .it("fails with the reason and the records to publish", (ctx) => {
      expect(ctx.stderr).to.contain(
        "CNAME preferences.example.com cname.knock.app",
      );
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(verifyResp(pending)),
    )
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: failed })),
    )
    .stub(pollTimer, "sleep", (stub) => stub.resolves())
    .stdout()
    .command(["domain verify", "links.example.com", "--wait", "--json"])
    .it("puts the records in the error with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout).error.message).to.contain(
        "CNAME preferences.example.com cname.knock.app",
      );
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(verifyResp(pending)),
    )
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub
        .onFirstCall()
        .resolves(errorResp(503))
        .onSecondCall()
        .rejects(new Error("socket hang up"))
        .onThirdCall()
        .resolves(factory.resp({ data: trackingDomain })),
    )
    .stub(pollTimer, "sleep", (stub) => stub.resolves())
    .stdout()
    .command(["domain verify", "links.example.com", "--wait"])
    .it("keeps waiting through brief errors", (ctx) => {
      sinon.assert.calledThrice(getStub());
      expect(ctx.stdout).to.contain("Domain `links.example.com` is verified");
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(verifyResp(pending)),
    )
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(errorResp(503)),
    )
    .stub(pollTimer, "sleep", (stub) => stub.resolves())
    .stdout()
    .command(["domain verify", "links.example.com", "--wait"])
    .catch(/Request failed/)
    .it("gives up when the errors go on", () => {
      sinon.assert.callCount(getStub(), MAX_POLL_FAILURES);
    });

  for (const status of [401, 403, 404]) {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
        stub.resolves(verifyResp(pending)),
      )
      .stub(KnockApiV1.prototype, "getDomain", (stub) =>
        stub.resolves(errorResp(status)),
      )
      .stub(pollTimer, "sleep", (stub) => stub.resolves())
      .stdout()
      .command(["domain verify", "links.example.com", "--wait"])
      .catch(/Request failed/)
      .it(`stops at once on a ${status} with a service token`, () => {
        sinon.assert.calledOnce(getStub());
      });
  }

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(verifyResp(pending)),
    )
    .stub(KnockApiV1.prototype, "getDomain", (stub) =>
      stub.resolves(factory.resp({ data: pending })),
    )
    .stub(pollTimer, "sleep", (stub) => stub.resolves())
    .stdout()
    .stderr()
    .command([
      "domain verify",
      "links.example.com",
      "--wait",
      "--timeout",
      "30",
    ])
    .catch(/is still pending after 30s/)
    .it("gives up after the timeout", (ctx) => {
      expect(ctx.stderr).to.contain(
        "CNAME links.example.com a-very-long-cname-target",
      );
      sinon.assert.calledThrice(getStub());
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(verifyResp(trackingDomain)),
    )
    .stub(KnockApiV1.prototype, "getDomain", (stub) => stub.resolves())
    .stdout()
    .command(["domain verify", "links.example.com", "--wait", "--json"])
    .it("returns a verified domain at once", (ctx) => {
      sinon.assert.notCalled(getStub());
      expect(JSON.parse(ctx.stdout)).to.eql(trackingDomain);
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
      stub.resolves(
        factory.resp({
          status: 404,
          statusText: "Not Found",
          data: { message: "The resource you requested does not exist" },
        }),
      ),
    )
    .stdout()
    .command(["domain verify", "missing.example.com"])
    .catch((error) => expect(error.message).to.contain("does not exist"))
    .it("shows the API's error for an unknown domain");

  for (const hostname of ["", "  "]) {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "verifyDomain", (stub) => stub.resolves())
      .command(["domain verify", hostname])
      .catch(/Value must not be empty/)
      .it(`does not make a request given "${hostname}" as the hostname`, () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.verifyDomain as sinon.SinonStub,
        );
      });
  }
});
