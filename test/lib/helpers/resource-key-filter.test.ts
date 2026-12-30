import {
  buildResourceKeyFilter,
  isFilterableResourceType,
} from "@/lib/helpers/resource-key-filter";

import { expect } from "../../support/oclif-test";

describe("lib/helpers/resource-key-filter", () => {
  describe("buildResourceKeyFilter", () => {
    it("keeps every key when no filter is configured", () => {
      const keyFilter = buildResourceKeyFilter();

      expect(keyFilter("foo")).to.equal(true);
      expect(buildResourceKeyFilter({})("foo")).to.equal(true);
    });

    it("drops keys in exclude", () => {
      const keyFilter = buildResourceKeyFilter({ exclude: ["foo"] });

      expect(keyFilter("foo")).to.equal(false);
      expect(keyFilter("bar")).to.equal(true);
      expect(keyFilter("foo-bar")).to.equal(true);
    });

    it("keeps only keys in include", () => {
      const keyFilter = buildResourceKeyFilter({ include: ["foo", "bar"] });

      expect(keyFilter("foo")).to.equal(true);
      expect(keyFilter("bar")).to.equal(true);
      expect(keyFilter("baz")).to.equal(false);
    });

    it("keeps nothing with an empty include", () => {
      const keyFilter = buildResourceKeyFilter({ include: [] });

      expect(keyFilter("foo")).to.equal(false);
    });

    it("lets exclude win over include", () => {
      const keyFilter = buildResourceKeyFilter({
        include: ["onboarding-*"],
        exclude: ["onboarding-legacy"],
      });

      expect(keyFilter("onboarding-welcome")).to.equal(true);
      expect(keyFilter("onboarding-legacy")).to.equal(false);
      expect(keyFilter("billing")).to.equal(false);
    });

    it("matches * against any run of characters", () => {
      const keyFilter = buildResourceKeyFilter({
        exclude: ["test-*", "*-wip"],
      });

      expect(keyFilter("test-")).to.equal(false);
      expect(keyFilter("test-signup")).to.equal(false);
      expect(keyFilter("signup-wip")).to.equal(false);
      expect(keyFilter("signup")).to.equal(true);
      expect(keyFilter("my-test-signup")).to.equal(true);
    });

    it("treats other characters literally and ignores case", () => {
      const keyFilter = buildResourceKeyFilter({ exclude: ["a.b", "Foo"] });

      expect(keyFilter("a.b")).to.equal(false);
      expect(keyFilter("axb")).to.equal(true);
      expect(keyFilter("foo")).to.equal(false);
    });
  });

  describe("isFilterableResourceType", () => {
    it("is true for resource types kept in keyed directories", () => {
      expect(isFilterableResourceType("workflow")).to.equal(true);
      expect(isFilterableResourceType("guide")).to.equal(true);
    });

    it("is false for translations, tags and preference categories", () => {
      expect(isFilterableResourceType("translation")).to.equal(false);
      expect(isFilterableResourceType("tag")).to.equal(false);
      expect(isFilterableResourceType("preference_category")).to.equal(false);
    });
  });
});
