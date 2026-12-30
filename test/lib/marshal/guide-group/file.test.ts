import * as path from "node:path";

import * as fs from "fs-extra";

import { factory } from "@/../test/support";
import { sandboxDir } from "@/lib/helpers/const";
import {
  buildGuideGroupsFile,
  readGuideGroupsFile,
} from "@/lib/marshal/guide-group";

import { expect } from "../../../support/oclif-test";

const write = (content: string) =>
  fs.outputFileSync(path.resolve(sandboxDir, "groups.json"), content);

describe("lib/marshal/guide-group/file", () => {
  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
  });

  afterEach(() => fs.removeSync(sandboxDir));

  describe("buildGuideGroupsFile", () => {
    it("keys groups by key and keeps only the writable fields", () => {
      expect(
        buildGuideGroupsFile([
          factory.guideGroup({ display_interval: null, preview_url: null }),
        ]),
      ).to.deep.equal({
        default: {
          display_interval: null,
          preview_url: null,
          display_sequence: {
            unthrottled: ["welcome-modal"],
            throttled: ["onboarding-tour", "changelog-banner"],
          },
        },
      });
    });
  });

  describe("readGuideGroupsFile", () => {
    it("returns nothing when there is no file", async () => {
      expect(await readGuideGroupsFile(sandboxDir)).to.deep.equal([
        undefined,
        [],
      ]);
    });

    it("reads a pulled file", async () => {
      const file = buildGuideGroupsFile([factory.guideGroup()]);
      write(JSON.stringify(file));
      expect(await readGuideGroupsFile(sandboxDir)).to.deep.equal([file, []]);
    });

    it("rejects bad JSON, a non-object, and bad entries", async () => {
      for (const content of [
        "{",
        "[]",
        "null",
        '{"default": 1}',
        '{"default": {"key": "default"}}',
      ]) {
        write(content);
        // eslint-disable-next-line no-await-in-loop
        const [file, errors] = await readGuideGroupsFile(sandboxDir);
        expect(file).to.equal(undefined);
        expect(errors).to.have.length(1);
      }
    });
  });
});
