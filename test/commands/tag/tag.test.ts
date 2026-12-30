import * as path from "node:path";

import KnockMgmt from "@knocklabs/mgmt";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { sandboxDir } from "@/lib/helpers/const";

import { expect, test } from "../../support/oclif-test";

const billingTag = {
  name: "billing",
  description: "Billing workflows",
  color: "#3B82F6",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-02T00:00:00Z",
};

const alertsTag = {
  name: "alerts",
  description: null,
  color: null,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

const tagsJson = path.resolve(sandboxDir, "tags.json");

const withTags = () =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockMgmt.Tags.prototype, "list", (stub) =>
      stub.resolves({ entries: [alertsTag, billingTag] }),
    );

const currCwd = process.cwd();

describe("commands/tag", () => {
  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
    process.chdir(sandboxDir);
  });
  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  describe("list", () => {
    withTags()
      .stdout()
      .command(["tag list"])
      .it("renders every tag", (ctx) => {
        expect(ctx.stdout).to.contain("Showing 2 tags");
        expect(ctx.stdout).to.contain("billing");
        expect(ctx.stdout).to.contain("#3B82F6");
      });

    withTags()
      .stdout()
      .command(["tag list", "--json"])
      .it("returns the tags as json", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.eql([alertsTag, billingTag]);
      });
  });

  describe("get", () => {
    withTags()
      .stdout()
      .command(["tag get", "billing"])
      .it("renders the named tag", (ctx) => {
        expect(ctx.stdout).to.contain("Billing workflows");
      });

    withTags()
      .command(["tag get", "missing"])
      .catch((error) => expect(error.message).to.contain("`missing` not found"))
      .it("errors when there is no tag by that name");
  });

  describe("pull", () => {
    withTags()
      .stdout()
      .command(["tag pull", "--all", "--force"])
      .it("writes every tag to tags.json without timestamps", () => {
        expect(fs.readJsonSync(tagsJson)).to.eql({
          alerts: { description: null, color: null },
          billing: { description: "Billing workflows", color: "#3B82F6" },
        });
      });

    withTags()
      .do(() => fs.outputJsonSync(tagsJson, { local: { color: "#000000" } }))
      .stdout()
      .command(["tag pull", "billing", "--force"])
      .it("adds one tag to tags.json and keeps the others", () => {
        expect(fs.readJsonSync(tagsJson)).to.eql({
          local: { color: "#000000" },
          billing: { description: "Billing workflows", color: "#3B82F6" },
        });
      });

    withTags()
      .do(() => fs.outputFileSync(tagsJson, "{ not json"))
      .command(["tag pull", "billing", "--force"])
      .catch((error) => expect(error.message).to.contain("tags.json"))
      .it("leaves an invalid tags.json alone");

    withTags()
      .command(["tag pull", "--force"])
      .catch((error) => expect(error.message).to.contain("tagName"))
      .it("needs a tag name or --all");

    withTags()
      .stdout()
      .command(["tag pull", "--all", "--force", "--config-dir", "config"])
      .it("writes tags.json into --config-dir", () => {
        expect(
          fs.pathExistsSync(path.resolve(sandboxDir, "config", "tags.json")),
        ).to.be.true;
      });
  });

  describe("push", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() =>
        fs.outputJsonSync(tagsJson, {
          billing: { description: "Billing workflows", color: "#3B82F6" },
          alerts: {},
        }),
      )
      .stub(KnockMgmt.Tags.prototype, "upsert", (stub) => stub.resolves({}))
      .stdout()
      .command(["tag push", "--all"])
      .it("upserts every tag in tags.json, sending both fields", (ctx) => {
        const upsert = KnockMgmt.Tags.prototype.upsert as sinon.SinonStub;
        sinon.assert.calledTwice(upsert);
        sinon.assert.calledWithExactly(upsert, "billing", {
          tag: { description: "Billing workflows", color: "#3B82F6" },
        });
        sinon.assert.calledWithExactly(upsert, "alerts", {
          tag: { description: null, color: null },
        });
        expect(ctx.stdout).to.contain("Successfully pushed 2 tag(s)");
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() =>
        fs.outputJsonSync(tagsJson, { billing: {}, alerts: { color: 1 } }),
      )
      .stub(KnockMgmt.Tags.prototype, "upsert", (stub) => stub.resolves({}))
      .command(["tag push", "--all"])
      .catch((error) => {
        expect(error.message).to.contain('"color" must be a string or null');
        sinon.assert.notCalled(
          KnockMgmt.Tags.prototype.upsert as sinon.SinonStub,
        );
      })
      .it("rejects an invalid tags.json before pushing anything");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() =>
        fs.outputJsonSync(tagsJson, {
          billing: {},
          alerts: { colour: "#3B82F6" },
        }),
      )
      .stub(KnockMgmt.Tags.prototype, "upsert", (stub) => stub.resolves({}))
      .command(["tag push", "--all"])
      .catch((error) => {
        expect(error.message).to.contain('unknown field "colour"');
        sinon.assert.notCalled(
          KnockMgmt.Tags.prototype.upsert as sinon.SinonStub,
        );
      })
      .it("rejects unknown fields before pushing anything");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() => fs.outputJsonSync(tagsJson, { billing: {} }))
      .command(["tag push", "alerts"])
      .catch((error) => expect(error.message).to.contain("`alerts` not found"))
      .it("errors when the named tag is not in tags.json");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() => fs.outputJsonSync(tagsJson, { billing: {} }))
      .command(["tag push", "constructor"])
      .catch((error) =>
        expect(error.message).to.contain("`constructor` not found"),
      )
      .it("does not treat object prototype keys as tags");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["tag push", "--all"])
      .catch((error) => expect(error.message).to.contain("No tags.json found"))
      .it("errors when there is no tags.json");
  });
});
