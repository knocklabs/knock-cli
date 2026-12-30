import { parseRegion, siteFromAccessToken } from "@/lib/sites";

import { expect } from "../support/oclif-test";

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

  describe("parseRegion", () => {
    it("reads a region in any case, or a site id", () => {
      expect(parseRegion("eu")).to.equal("eu");
      expect(parseRegion(" EU ")).to.equal("eu");
      expect(parseRegion("eu1")).to.equal("eu");
      expect(parseRegion("US1")).to.equal("us");
    });

    it("explains an unknown region", () => {
      expect(() => parseRegion("ap")).to.throw('Unknown region "ap"');
    });
  });
});
