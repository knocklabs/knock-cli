import * as sinon from "sinon";

import { factory } from "@/../test/support";
import { MAX_POLL_FAILURES } from "@/commands/domain/verify";
import KnockApiV1 from "@/lib/api-v1";
import auth from "@/lib/auth";
import { pollTimer } from "@/lib/marshal/domain";
import { UserConfig, UserConfigStore } from "@/lib/user-config";

import { expect, test } from "../../support/oclif-test";
import { failedPreferenceDomain, trackingDomain } from "./fixtures";

const pending = { ...trackingDomain, status: "pending", environments: [] };
const failed = { ...failedPreferenceDomain, domain: "links.example.com" };

const verifyResp = (domain: unknown) => factory.resp({ data: { domain } });
const errorResp = (status: number) =>
  factory.resp({ status, data: { message: "Request failed" } });
const getStub = () => KnockApiV1.prototype.getDomain as sinon.SinonStub;
const sleepStub = () => pollTimer.sleep as sinon.SinonStub;
const sleeps = () => sleepStub().args.map(([ms]) => ms);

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

  describe("given a user session that expires during the wait", () => {
    let userConfig: UserConfig;

    test
      .do(() => {
        userConfig = {
          userSession: factory.authenticatedSession({ accessToken: "first" }),
        };
      })
      .stub(UserConfigStore.prototype, "get", (stub) =>
        stub.callsFake(() => userConfig),
      )
      .stub(UserConfigStore.prototype, "set", (stub) =>
        stub.callsFake(async (updated: UserConfig) => {
          userConfig = { ...userConfig, ...updated };
          return userConfig;
        }),
      )
      // The first refresh is the one every command does as it starts.
      .stub(auth, "refreshAccessToken", (stub) =>
        stub
          .onFirstCall()
          .resolves(factory.authenticatedSession({ accessToken: "second" }))
          .onSecondCall()
          .resolves(factory.authenticatedSession({ accessToken: "third" })),
      )
      .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
        stub.resolves(verifyResp(pending)),
      )
      .stub(KnockApiV1.prototype, "getDomain", (stub) =>
        stub
          .onFirstCall()
          .resolves(errorResp(401))
          .onSecondCall()
          .resolves(factory.resp({ data: trackingDomain })),
      )
      .stub(pollTimer, "sleep", (stub) => stub.resolves())
      .stdout()
      .command(["domain verify", "links.example.com", "--wait"])
      .it("refreshes the token once and carries on", (ctx) => {
        const refresh = auth.refreshAccessToken as sinon.SinonStub;
        sinon.assert.calledTwice(refresh);
        sinon.assert.callOrder(
          refresh,
          KnockApiV1.prototype.verifyDomain as sinon.SinonStub,
          getStub(),
          refresh,
          getStub(),
        );
        sinon.assert.calledTwice(getStub());

        // The check after the refresh uses the new token.
        const { client } = getStub().secondCall.thisValue as KnockApiV1;
        expect(client.defaults.headers.Authorization).to.equal("Bearer third");
        expect(ctx.stdout).to.contain("Domain `links.example.com` is verified");
      });
  });

  describe("given a domain that stays pending", () => {
    let now: number;

    // Runs on a fake clock, where each check takes `checkMs`, or as long as it's allowed to.
    const waitWithTimeout = (timeout: string, checkMs: number) =>
      test
        .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
        .do(() => {
          now = 0;
        })
        .stub(KnockApiV1.prototype, "verifyDomain", (stub) =>
          stub.resolves(verifyResp(pending)),
        )
        .stub(KnockApiV1.prototype, "getDomain", (stub) =>
          stub.callsFake(async (_props, config: { timeout: number }) => {
            now += Math.min(checkMs, config.timeout);
            if (checkMs > config.timeout) throw new Error("timeout exceeded");
            return factory.resp({ data: pending });
          }),
        )
        .stub(pollTimer, "now", (stub) => stub.callsFake(() => now))
        .stub(pollTimer, "sleep", (stub) =>
          stub.callsFake(async (ms: number) => {
            now += ms;
          }),
        )
        .stdout()
        .stderr()
        .command([
          "domain verify",
          "links.example.com",
          "--wait",
          "--timeout",
          timeout,
        ])
        .catch(new RegExp(`is still pending after ${timeout}s`));

    waitWithTimeout("30", 0).it(
      "checks a last time before the timeout",
      (ctx) => {
        expect(sleeps()).to.eql([10_000, 10_000, 8000]);
        sinon.assert.calledThrice(getStub());
        expect(ctx.stderr).to.contain(
          "CNAME links.example.com a-very-long-cname-target",
        );
      },
    );

    waitWithTimeout("19", 0).it(
      "waits out a timeout that isn't a multiple of the interval",
      () => expect(sleeps()).to.eql([10_000, 7000]),
    );

    waitWithTimeout("30", 9000).it("counts slow checks as time waited", () => {
      expect(sleeps()).to.eql([10_000, 9000]);
      expect(now).to.equal(30_000);
    });

    waitWithTimeout("60", Number.POSITIVE_INFINITY).it(
      "cuts off stalled checks, and ends at the timeout",
      () => {
        const limits = getStub().args.map(([, config]) => config.timeout);
        expect(limits).to.eql([30_000, 10_000]);
        expect(now).to.equal(60_000);
      },
    );
  });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "verifyDomain", (stub) => stub.resolves())
    .command(["domain verify", "links.example.com", "--timeout", "60"])
    .catch(/--wait/)
    .it("does not make a request given --timeout without --wait", () => {
      sinon.assert.notCalled(
        KnockApiV1.prototype.verifyDomain as sinon.SinonStub,
      );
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
