import * as path from "node:path";

import KnockMgmt from "@knocklabs/mgmt";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { sandboxDir } from "@/lib/helpers/const";
import { formatDate } from "@/lib/helpers/date";

import { expect, test } from "../../support/oclif-test";

const alerts = {
  name: "alerts",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

const billing = {
  name: "billing",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-02T00:00:00Z",
};

const retired = {
  name: "retired",
  archived_at: "2026-12-03T00:00:00Z",
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-03T00:00:00Z",
};

const categoriesJson = path.resolve(sandboxDir, "preference_categories.json");

const withCategories = () =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockMgmt.PreferenceCategories.prototype, "list", (stub) =>
      stub.resolves({ entries: [alerts, billing, retired] }),
    );

const currCwd = process.cwd();

describe("commands/preference-category", () => {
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
    withCategories()
      .stdout()
      .command(["preference-category list"])
      .it("renders every category", (ctx) => {
        expect(ctx.stdout).to.contain("Showing 3 preference categories");
        expect(ctx.stdout).to.contain("billing");
        expect(ctx.stdout).to.contain("Archived at");
        const archivedAt = formatDate(retired.archived_at);
        const retiredRow = ctx.stdout
          .split("\n")
          .find((line) => line.includes("retired"));
        expect(retiredRow?.split(archivedAt).length).to.equal(3);
        const billingRow = ctx.stdout
          .split("\n")
          .find((line) => line.includes("billing"));
        expect(billingRow?.split(archivedAt).length).to.be.lessThan(3);
      });

    withCategories()
      .stdout()
      .command(["preference-category list", "--json"])
      .it("returns the categories as json", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.eql([alerts, billing, retired]);
      });
  });

  describe("get", () => {
    withCategories()
      .stdout()
      .command(["preference-category get", "retired"])
      .it("renders the named category with its archived date", (ctx) => {
        expect(ctx.stdout).to.contain("retired");
        expect(ctx.stdout).to.contain("Archived at");
      });

    withCategories()
      .command(["preference-category get", "missing"])
      .catch((error) => expect(error.message).to.contain("`missing` not found"))
      .it("errors when there is no category by that name");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockMgmt.PreferenceCategories.prototype, "list", (stub) =>
        stub.resolves({
          entries: [{ ...retired, name: "alerts" }, alerts],
        }),
      )
      .stdout()
      .command(["preference-category get", "alerts", "--json"])
      .it("prefers the active category over an archived one", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.eql(alerts);
      });
  });

  describe("pull", () => {
    withCategories()
      .stdout()
      .command(["preference-category pull", "--all", "--force"])
      .it("writes the names of active categories", () => {
        expect(fs.readJsonSync(categoriesJson)).to.eql(["alerts", "billing"]);
      });

    withCategories()
      .do(() => fs.outputJsonSync(categoriesJson, ["local"]))
      .stdout()
      .command(["preference-category pull", "billing", "--force"])
      .it("adds one category and keeps the others", () => {
        expect(fs.readJsonSync(categoriesJson)).to.eql(["local", "billing"]);
      });

    withCategories()
      .command(["preference-category pull", "retired", "--force"])
      .catch((error) => expect(error.message).to.contain("`retired` not found"))
      .it("does not pull an archived category");
  });

  describe("push", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() => fs.outputJsonSync(categoriesJson, ["alerts", "billing"]))
      .stub(KnockMgmt.PreferenceCategories.prototype, "upsert", (stub) =>
        stub.resolves({}),
      )
      .stdout()
      .command(["preference-category push", "--all"])
      .it("upserts every category in the file", (ctx) => {
        const upsert = KnockMgmt.PreferenceCategories.prototype
          .upsert as sinon.SinonStub;
        sinon.assert.calledTwice(upsert);
        sinon.assert.calledWithExactly(upsert, "alerts");
        sinon.assert.calledWithExactly(upsert, "billing");
        expect(ctx.stdout).to.contain(
          "Successfully pushed 2 preference category(s)",
        );
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() => fs.outputJsonSync(categoriesJson, { alerts: {} }))
      .stub(KnockMgmt.PreferenceCategories.prototype, "upsert", (stub) =>
        stub.resolves({}),
      )
      .command(["preference-category push", "--all"])
      .catch((error) => {
        expect(error.message).to.contain(
          "must be an array of preference category names",
        );
        sinon.assert.notCalled(
          KnockMgmt.PreferenceCategories.prototype.upsert as sinon.SinonStub,
        );
      })
      .it("rejects a file that is not an array of names");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .do(() => fs.outputJsonSync(categoriesJson, ["alerts"]))
      .command(["preference-category push", "billing"])
      .catch((error) => expect(error.message).to.contain("`billing` not found"))
      .it("errors when the named category is not in the file");
  });
});
