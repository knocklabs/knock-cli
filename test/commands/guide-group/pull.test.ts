import * as path from "node:path";

import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import enquirer from "enquirer";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { GUIDE_GROUP_JSON } from "@/lib/marshal/guide-group";

const whoami = {
  account_name: "Collab.io",
  account_slug: "collab-io",
  service_token_name: "My cool token",
};

const expectedFile = {
  key: "default",
  display_interval: { unit: "hours", value: 1 },
  preview_url: "https://app.example.com/preview",
  display_sequence: {
    unthrottled: ["welcome-modal"],
    throttled: ["onboarding-tour", "changelog-banner"],
  },
  __readonly: { name: "Default" },
};

const currCwd = process.cwd();

describe("commands/guide-group/pull", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
    process.chdir(sandboxDir);
  });
  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  describe("given a guide group key and --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
        stub.resolves(factory.resp({ data: factory.guideGroup() })),
      )
      .stdout()
      .command([
        "guide-group pull",
        "default",
        "--environment",
        "production",
        "--force",
      ])
      .it("writes guide_group.json for the environment", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getGuideGroup as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.guideGroupKey === "default" &&
              flags.environment === "production",
          ),
        );

        const abspath = path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON);
        expect(fs.readJsonSync(abspath)).to.deep.equal(expectedFile);
        expect(ctx.stdout).to.contain("Successfully created `default` at");
        expect(ctx.stdout).to.contain("`production` environment");
      });
  });

  describe("given run inside an existing guide group directory", () => {
    beforeEach(() => {
      fs.outputJsonSync(path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON), {
        key: "default",
        stale: true,
      });
      process.chdir(path.resolve(sandboxDir, "default"));
    });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
        stub.resolves(factory.resp({ data: factory.guideGroup() })),
      )
      .stdout()
      .command(["guide-group pull"])
      .it("infers the key and overwrites the file", (ctx) => {
        const abspath = path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON);
        expect(fs.readJsonSync(abspath)).to.deep.equal(expectedFile);
        expect(ctx.stdout).to.contain("Successfully updated `default`");
      });
  });

  describe("given the prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
        stub.resolves(factory.resp({ data: factory.guideGroup() })),
      )
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.onFirstCall().resolves({ input: false }),
      )
      .stdout()
      .command(["guide-group pull", "default"])
      .it("does not fetch or write anything", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.getGuideGroup as sinon.SinonStub,
        );
        expect(fs.pathExistsSync(path.resolve(sandboxDir, "default"))).to.equal(
          false,
        );
      });
  });

  describe("given the API returns an error", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
        stub.resolves(
          factory.resp({
            status: 404,
            statusText: "Not found",
            data: {
              code: "resource_missing",
              message: "The resource you requested does not exist",
              status: 404,
              type: "api_error",
            },
          }),
        ),
      )
      .stdout()
      .command(["guide-group pull", "other", "--force"])
      .catch((error) =>
        expect(error.message).to.contain(
          "The resource you requested does not exist",
        ),
      )
      .it("errors and writes nothing", () => {
        expect(fs.pathExistsSync(path.resolve(sandboxDir, "other"))).to.equal(
          false,
        );
      });
  });

  describe("given --all", () => {
    beforeEach(() => {
      fs.outputJsonSync(
        path.resolve(sandboxDir, "guide-groups", "stale", GUIDE_GROUP_JSON),
        { key: "stale" },
      );
    });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "listGuideGroups", (stub) =>
        stub.resolves(
          factory.resp({
            data: {
              entries: [factory.guideGroup()],
              page_info: { after: null, before: null, page_size: 1 },
            },
          }),
        ),
      )
      .stdout()
      .command([
        "guide-group pull",
        "--all",
        "--guide-groups-dir",
        "guide-groups",
        "--branch",
        "my-branch",
        "--force",
      ])
      .it("writes every group and prunes the rest", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.listGuideGroups as sinon.SinonStub,
          sinon.match(({ flags }) => flags.branch === "my-branch"),
        );

        const dir = path.resolve(sandboxDir, "guide-groups");
        expect(
          fs.readJsonSync(path.resolve(dir, "default", GUIDE_GROUP_JSON)),
        ).to.deep.equal(expectedFile);
        expect(fs.pathExistsSync(path.resolve(dir, "stale"))).to.equal(false);
      });
  });
});
