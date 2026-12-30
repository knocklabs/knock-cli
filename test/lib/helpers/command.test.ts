import { formatCommandScope, formatScopeFlags } from "@/lib/helpers/command";

import { expect } from "../../support/oclif-test";

describe("lib/helpers/command", () => {
  describe("formatCommandScope", () => {
    it("returns the correct string for an environment", () => {
      const result = formatCommandScope({ environment: "test-environment" });
      expect(result).to.equal("`test-environment` environment");
    });

    it("returns the correct string for a branch", () => {
      const result = formatCommandScope({
        environment: "test-environment",
        branch: "my-feature-branch-123",
      });
      expect(result).to.equal("`my-feature-branch-123` branch");
    });

    it("returns the account default when no scope is supplied", () => {
      const result = formatCommandScope({});
      expect(result).to.equal("account default environment");
    });
  });

  describe("formatScopeFlags", () => {
    it("returns the environment flag", () => {
      expect(formatScopeFlags({ environment: "staging" })).to.equal(
        "--environment staging",
      );
    });

    it("returns the environment and branch flags", () => {
      expect(
        formatScopeFlags({ environment: "development", branch: "my-branch" }),
      ).to.equal("--environment development --branch my-branch");
    });

    it("returns an empty string when no scope is supplied", () => {
      expect(formatScopeFlags({})).to.equal("");
    });
  });
});
