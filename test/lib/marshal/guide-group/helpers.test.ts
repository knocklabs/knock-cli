import { factory } from "@/../test/support";
import {
  buildGuideGroupsFile,
  formatDisplayInterval,
  toGuideGroupInput,
  validateGuideGroupContent,
} from "@/lib/marshal/guide-group";

import { expect } from "../../../support/oclif-test";

describe("lib/marshal/guide-group", () => {
  describe("toGuideGroupInput", () => {
    it("sends only the writable fields that are present", () => {
      expect(
        toGuideGroupInput({
          key: "default",
          name: "Default",
          preview_url: null,
          created_at: "x",
        }),
      ).to.deep.equal({ preview_url: null });
    });

    it("returns an empty payload for a file with no writable fields", () => {
      expect(toGuideGroupInput({ key: "default" })).to.deep.equal({});
    });
  });

  describe("validateGuideGroupContent", () => {
    it("accepts a pulled entry", () => {
      const content = buildGuideGroupsFile([factory.guideGroup()]).default;
      expect(validateGuideGroupContent(content)).to.deep.equal([]);
    });

    it("accepts nulls and missing fields", () => {
      expect(
        validateGuideGroupContent({
          display_interval: null,
          preview_url: null,
        }),
      ).to.deep.equal([]);
      expect(validateGuideGroupContent({ preview_url: null })).to.deep.equal(
        [],
      );
    });

    it("rejects a file with no writable fields", () => {
      expect(validateGuideGroupContent({ key: "default" })[0]).to.contain(
        "Nothing to push",
      );
    });

    it("rejects a bad display interval", () => {
      for (const display_interval of [
        { unit: "months", value: 1 },
        { unit: "hours", value: 0 },
        { unit: "hours", value: 1.5 },
        { unit: "hours" },
        "1h",
        [],
      ]) {
        expect(validateGuideGroupContent({ display_interval })).to.have.length(
          1,
        );
      }
    });

    it("rejects a non-string preview url", () => {
      expect(validateGuideGroupContent({ preview_url: 1 })).to.have.length(1);
    });

    it("rejects a display sequence without both lists", () => {
      for (const display_sequence of [
        null,
        { unthrottled: [] },
        { unthrottled: [], throttled: [1] },
        [],
      ]) {
        expect(validateGuideGroupContent({ display_sequence })).to.have.length(
          1,
        );
      }
    });

    it("names guides listed more than once", () => {
      expect(
        validateGuideGroupContent({
          display_sequence: { unthrottled: ["a", "b"], throttled: ["b", "a"] },
        }),
      ).to.deep.equal(['"display_sequence" lists guides more than once: b, a']);
    });
  });

  describe("formatDisplayInterval", () => {
    it("formats singular, plural and empty intervals", () => {
      expect(formatDisplayInterval({ unit: "hours", value: 1 })).to.equal(
        "1 hour",
      );
      expect(formatDisplayInterval({ unit: "days", value: 2 })).to.equal(
        "2 days",
      );
      expect(formatDisplayInterval(null)).to.equal("No wait");
    });
  });
});
