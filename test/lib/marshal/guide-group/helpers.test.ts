import { expect } from "@oclif/test";

import { factory } from "@/../test/support";
import {
  buildGuideGroupDirBundle,
  formatDisplayInterval,
  GUIDE_GROUP_JSON,
  isUnchangedFromRemote,
  reconcileWithRemote,
  toGuideGroupInput,
  validateGuideGroupContent,
} from "@/lib/marshal/guide-group";

describe("lib/marshal/guide-group", () => {
  describe("buildGuideGroupDirBundle", () => {
    it("keeps writable fields, moves the name under __readonly, drops timestamps", () => {
      const bundle = buildGuideGroupDirBundle(
        factory.guideGroup({ display_interval: null, preview_url: null }),
      );

      expect(bundle[GUIDE_GROUP_JSON]).to.deep.equal({
        key: "default",
        display_interval: null,
        preview_url: null,
        display_sequence: {
          unthrottled: ["welcome-modal"],
          throttled: ["onboarding-tour", "changelog-banner"],
        },
        __readonly: { name: "Default" },
      });
    });
  });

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
    it("accepts a pulled file", () => {
      const content = buildGuideGroupDirBundle(factory.guideGroup())[
        GUIDE_GROUP_JSON
      ];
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

  describe("reconcileWithRemote", () => {
    const remote = factory.guideGroup();

    it("leaves a payload without a display sequence alone", () => {
      const input = { preview_url: null };
      expect(reconcileWithRemote(input, remote)).to.deep.equal({
        input,
        skippedKeys: [],
      });
    });

    it("drops keys the remote group doesn't have, keeping the order", () => {
      const result = reconcileWithRemote(
        {
          display_sequence: {
            unthrottled: ["gone", "welcome-modal"],
            throttled: ["changelog-banner", "not-promoted", "onboarding-tour"],
          },
        },
        remote,
      );

      expect(result.skippedKeys).to.deep.equal(["gone", "not-promoted"]);
      expect(result.input.display_sequence).to.deep.equal({
        unthrottled: ["welcome-modal"],
        throttled: ["changelog-banner", "onboarding-tour"],
      });
    });
  });

  describe("isUnchangedFromRemote", () => {
    const remote = factory.guideGroup();

    it("is true when every sent field matches", () => {
      expect(
        isUnchangedFromRemote(
          {
            display_interval: { unit: "hours", value: 1 },
            display_sequence: remote.display_sequence,
          },
          remote,
        ),
      ).to.equal(true);
      expect(isUnchangedFromRemote({}, remote)).to.equal(true);
    });

    it("is false when the order or a field differs", () => {
      expect(
        isUnchangedFromRemote(
          {
            display_sequence: {
              unthrottled: ["welcome-modal"],
              throttled: ["changelog-banner", "onboarding-tour"],
            },
          },
          remote,
        ),
      ).to.equal(false);
      expect(isUnchangedFromRemote({ preview_url: null }, remote)).to.equal(
        false,
      );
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
