import enquirer from "enquirer";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect, test } from "../../support/oclif-test";
import { failedPreferenceDomain, trackingDomain } from "./fixtures";

const listResp = (pageInfo = {}) =>
  factory.resp({
    data: {
      entries: [trackingDomain, failedPreferenceDomain],
      page_info: factory.pageInfo(pageInfo),
    },
  });

const listStub = () => KnockApiV1.prototype.listDomains as sinon.SinonStub;

describe("commands/domain/list", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "listDomains", (stub) =>
      stub.resolves(listResp()),
    )
    .stdout()
    .command(["domain list", "--type", "tracking_link", "--limit", "5"])
    .it("lists the domains with where they're active", (ctx) => {
      sinon.assert.calledWith(
        listStub(),
        sinon.match({ flags: { type: "tracking_link", limit: 5 } }),
      );
      expect(ctx.stdout).to.contain("Showing 2 domains");
      expect(ctx.stdout).to.contain("links.example.com");
      expect(ctx.stdout).to.contain("development, production");
      expect(ctx.stdout).to.contain("preferences.example.com");
      expect(ctx.stdout).to.contain("failed");
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "listDomains", (stub) =>
      stub.resolves(listResp()),
    )
    .stdout()
    .command(["domain list", "--json"])
    .it("returns the response with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout).entries).to.eql([
        trackingDomain,
        failedPreferenceDomain,
      ]);
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "listDomains", (stub) =>
      stub
        .onFirstCall()
        .resolves(listResp({ after: "next-cursor" }))
        .onSecondCall()
        .resolves(listResp()),
    )
    .stub(enquirer.prototype, "prompt", (stub) => stub.resolves({ input: "n" }))
    .stdout()
    .command(["domain list"])
    .it("fetches the next page", () => {
      sinon.assert.calledTwice(listStub());
      sinon.assert.calledWith(
        listStub().secondCall,
        sinon.match({ flags: { after: "next-cursor" } }),
      );
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .command(["domain list", "--type", "managed_email"])
    .exit(2)
    .it("rejects an unknown type");
});
