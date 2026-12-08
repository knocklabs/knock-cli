import * as path from "node:path";

import { expect } from "@oclif/test";
import * as fs from "fs-extra";

import { sandboxDir } from "@/lib/helpers/const";
import { readJson, tryJsonParseRef } from "@/lib/helpers/json";

describe("lib/helpers/json", () => {
  describe("readJson", () => {
    before(() => fs.removeSync(sandboxDir));
    afterEach(() => fs.removeSync(sandboxDir));

    describe("given a file path with valid json content", () => {
      it("returns a parsed json object with no errors", async () => {
        const validJsonStr = `{"hello": "world!"}`;
        const filePath = path.resolve(sandboxDir, "foo.json");

        await fs.outputFile(filePath, validJsonStr);

        const [payload, errors] = await readJson(filePath);

        expect(payload).to.eql({ hello: "world!" });
        expect(errors).to.eql([]);
      });
    });

    describe("given a file path with invalid json content", () => {
      it("returns a parsed json object with no errors", async () => {
        const invalidJson = `{hello: "world!",}`;
        const filePath = path.resolve(sandboxDir, "bar.json");

        await fs.outputFile(filePath, invalidJson);

        const [payload, errors] = await readJson(filePath);

        expect(payload).to.equal(undefined);
        expect(errors).to.have.lengthOf(1);
      });
    });
  });

  describe("tryJsonParseRef", () => {
    it("keeps a numeric id as the string given", () => {
      expect(tryJsonParseRef("12")).to.equal("12");
      expect(tryJsonParseRef("007")).to.equal("007");
      expect(tryJsonParseRef("12345678901234567890")).to.equal(
        "12345678901234567890",
      );
    });

    it("keeps booleans and null as the string given", () => {
      expect(tryJsonParseRef("true")).to.equal("true");
      expect(tryJsonParseRef("null")).to.equal("null");
    });

    it("keeps a non-JSON string as is", () => {
      expect(tryJsonParseRef("alice")).to.equal("alice");
      expect(tryJsonParseRef("12,13")).to.equal("12,13");
    });

    it("unwraps a JSON string", () => {
      expect(tryJsonParseRef('"12"')).to.equal("12");
    });

    it("parses a JSON object or array", () => {
      expect(tryJsonParseRef('{"id": "a", "collection": "b"}')).to.eql({
        id: "a",
        collection: "b",
      });
      expect(tryJsonParseRef('["12", {"id": "a"}]')).to.eql([
        "12",
        { id: "a" },
      ]);
    });
  });
});
