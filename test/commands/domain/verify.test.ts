import { expect, test } from "@oclif/test";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { pollTimer } from "@/lib/marshal/domain";

import { failedPreferenceDomain, trackingDomain } from "./fixtures";

const pending = { ...trackingDomain, status: "pending", environments: [] };
const failed = { ...failedPreferenceDomain, domain: "links.example.com" };

const verifyResp = (domain: unknown) => factory.resp({ data: { domain } });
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
    .command(["domain verify", "links.example.com", "--wait"])
    .catch((error) => {
      expect(error.message).to.contain("Verifying `links.example.com` failed.");
      expect(error.message).to.contain("The CNAME record wasn't found.");
      expect(error.message).to.contain(
        "CNAME preferences.example.com cname.knock.app",
      );
    })
    .it("fails with the reason and the records to publish");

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
    .command([
      "domain verify",
      "links.example.com",
      "--wait",
      "--timeout",
      "30",
    ])
    .catch((error) => {
      expect(error.message).to.contain("is still pending after 30s");
      expect(error.message).to.contain(
        "CNAME links.example.com a-very-long-cname-target",
      );
    })
    .it("gives up after the timeout", () => {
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
});
