import { factory } from "@/../test/support";
import {
  formatCategories,
  formatStepSummary,
} from "@/lib/marshal/workflow/helpers";

import { expect } from "../../../support/oclif-test";

describe("lib/marshal/workflow/helpers", () => {
  describe("formatCategories", () => {
    describe("given a workflow with no categories", () => {
      it("returns an empty display string, default or configured", () => {
        const workflow = factory.workflow({ categories: undefined });

        expect(formatCategories(workflow)).to.equal("");
        expect(formatCategories(workflow, { emptyDisplay: "-" })).to.equal("-");
      });
    });

    describe("given a workflow with categories without truncating", () => {
      it("returns a string of categories joined by commas", () => {
        const workflow = factory.workflow({ categories: ["a", "b", "c"] });

        expect(formatCategories(workflow)).to.equal("a, b, c");
      });
    });

    describe("given a workflow with categories within a truncate threshold", () => {
      it("returns a string of categories joined by commas", () => {
        const workflow = factory.workflow({ categories: ["a", "b", "c"] });

        const result = formatCategories(workflow, { truncateAfter: 3 });
        expect(result).to.equal("a, b, c");
      });
    });

    describe("given a workflow with categories above a truncate threshold", () => {
      it("returns a string of categories joined by commas, plus the remaining count", () => {
        const workflow = factory.workflow({ categories: ["a", "b", "c", "d"] });

        const result = formatCategories(workflow, { truncateAfter: 2 });
        expect(result).to.equal("a, b (+ 2 more)");
      });
    });
  });

  // TODO: Write tests for formatStepSummary if/once the output is agreed.

  describe("formatStepSummary", () => {
    it("includes guide_key for in-app guide channel steps", () => {
      const step = factory.channelStep("in_app_guide", {
        guide_key: "onboarding",
      });

      expect(formatStepSummary(step)).to.include("Guide: onboarding");
      expect(formatStepSummary(step)).to.not.include("Channel:");
    });
  });
});
