import { expect } from "@oclif/test";

import { isSiteApiOrigin, siteFromAccessToken } from "@/lib/sites";

const jwt = (payload: Record<string, unknown>) =>
  [
    Buffer.from(JSON.stringify({ alg: "RS256" })).toString("base64url"),
    Buffer.from(JSON.stringify(payload)).toString("base64url"),
    "signature",
  ].join(".");

describe("lib/sites", () => {
  describe("siteFromAccessToken", () => {
    it("reads a bare account claim as us1", () => {
      expect(
        siteFromAccessToken(jwt({ "urn:knock:account": "acc_123" })),
      ).to.equal("us1");
    });

    it("reads the site prefix of an account claim", () => {
      expect(
        siteFromAccessToken(jwt({ "urn:knock:account": "eu1:acc_123" })),
      ).to.equal("eu1");
    });

    it("returns undefined for an unknown site, a missing claim or a non-JWT", () => {
      expect(
        siteFromAccessToken(jwt({ "urn:knock:account": "ap1:acc_123" })),
      ).to.equal(undefined);
      expect(siteFromAccessToken(jwt({ sub: "user_123" }))).to.equal(undefined);
      expect(siteFromAccessToken("not-a-jwt")).to.equal(undefined);
      expect(siteFromAccessToken("a.%%%.c")).to.equal(undefined);
    });
  });

  describe("isSiteApiOrigin", () => {
    it("accepts unset and known site origins", () => {
      expect(isSiteApiOrigin()).to.equal(true);
      expect(isSiteApiOrigin("https://control.knock.app")).to.equal(true);
      expect(isSiteApiOrigin("https://control.eu.knock.app/")).to.equal(true);
    });

    it("rejects a custom origin", () => {
      expect(isSiteApiOrigin("http://localhost:4001")).to.equal(false);
    });
  });
});
