import * as path from "node:path";

import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import GuideValidate from "@/commands/guide/validate";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { GUIDE_JSON } from "@/lib/marshal/guide";
import { GUIDE_GROUPS_JSON } from "@/lib/marshal/guide-group";

const currCwd = process.cwd();
const guidesDir = path.resolve(sandboxDir, "guides");
const groupsPath = path.resolve(guidesDir, GUIDE_GROUPS_JSON);

const pulledGroups = {
  default: {
    display_interval: { unit: "hours", value: 1 },
    preview_url: "https://app.example.com/preview",
    display_sequence: {
      unthrottled: ["welcome-modal"],
      throttled: ["onboarding-tour", "changelog-banner"],
    },
  },
};

const errorResp = (status: number, message: string) =>
  factory.resp({
    status,
    statusText: "Error",
    data: { code: "error", message, status, type: "api_error" },
  });

const setupPull = (
  groupsResp = factory.resp({
    data: {
      entries: [factory.guideGroup()],
      page_info: factory.pageInfo(),
    },
  }),
) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "listGuides", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: [factory.guide({ key: "welcome-modal" })],
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(KnockApiV1.prototype, "listGuideGroups", (stub) =>
      stub.resolves(groupsResp),
    );

describe("guide groups in commands/guide pull and push", () => {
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

  describe("guide pull --all", () => {
    setupPull()
      .stdout()
      .command([
        "guide pull",
        "--all",
        "--guides-dir",
        "guides",
        "--environment",
        "staging",
        "--force",
      ])
      .it("writes groups.json next to the guide dirs", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.listGuideGroups as sinon.SinonStub,
          sinon.match(({ flags }) => flags.environment === "staging"),
        );
        expect(fs.readJsonSync(groupsPath)).to.deep.equal(pulledGroups);
        expect(
          fs.pathExistsSync(
            path.resolve(guidesDir, "welcome-modal", GUIDE_JSON),
          ),
        ).to.equal(true);
      });

    describe("when the environment has no guide groups", () => {
      beforeEach(() => {
        fs.outputJsonSync(groupsPath, pulledGroups);
      });

      setupPull(
        factory.resp({
          data: { entries: [], page_info: factory.pageInfo() },
        }),
      )
        .stdout()
        .command(["guide pull", "--all", "--guides-dir", "guides", "--force"])
        .it("removes a stale groups.json", () => {
          expect(fs.pathExistsSync(groupsPath)).to.equal(false);
        });
    });

    describe("when listing guide groups fails", () => {
      beforeEach(() => {
        fs.outputJsonSync(groupsPath, pulledGroups);
      });

      setupPull(errorResp(403, "Not allowed to read guide groups"))
        .stdout()
        .stderr()
        .command(["guide pull", "--all", "--guides-dir", "guides", "--force"])
        .it("still pulls the guides, warns, and keeps groups.json", (ctx) => {
          expect(ctx.stderr).to.contain("Not allowed to read guide groups");
          expect(fs.readJsonSync(groupsPath)).to.deep.equal(pulledGroups);
          expect(
            fs.pathExistsSync(
              path.resolve(guidesDir, "welcome-modal", GUIDE_JSON),
            ),
          ).to.equal(true);
        });
    });

    describe("with --hide-uncommitted-changes", () => {
      setupPull()
        .stdout()
        .command([
          "guide pull",
          "--all",
          "--guides-dir",
          "guides",
          "--hide-uncommitted-changes",
          "--force",
        ])
        .it("lists only the pulled guides in groups.json", () => {
          expect(
            fs.readJsonSync(groupsPath).default.display_sequence,
          ).to.deep.equal({
            unthrottled: ["welcome-modal"],
            throttled: [],
          });
        });
    });
  });

  describe("guide push", () => {
    const remote = factory.guideGroup();

    const setup = (
      getResp = factory.resp({ data: remote }),
      updateResp = factory.resp({
        data: {
          guide_group: factory.guideGroup({
            display_interval: { unit: "minutes", value: 30 },
          }),
        },
      }),
    ) =>
      test
        .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
        .stub(GuideValidate, "validateAll", (stub) => stub.resolves([]))
        .stub(KnockApiV1.prototype, "upsertGuide", (stub) =>
          stub.resolves(
            factory.resp({
              data: { guide: { ...factory.guide(), __annotation: null } },
            }),
          ),
        )
        .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
          stub.resolves(getResp),
        )
        .stub(KnockApiV1.prototype, "updateGuideGroup", (stub) =>
          stub.resolves(updateResp),
        );

    const changedGroups = {
      default: {
        ...pulledGroups.default,
        display_interval: { unit: "minutes", value: 30 },
      },
    };

    describe("with --all and a groups.json", () => {
      beforeEach(() => {
        fs.outputJsonSync(
          path.resolve(guidesDir, "welcome-modal", GUIDE_JSON),
          {
            name: "Welcome",
          },
        );
        fs.outputJsonSync(groupsPath, changedGroups);
      });

      setup()
        .stdout()
        .command([
          "guide push",
          "--all",
          "--guides-dir",
          "guides",
          "--branch",
          "my-branch",
          "--commit",
        ])
        .it("pushes the guides, then each changed guide group", (ctx) => {
          const upsert = KnockApiV1.prototype.upsertGuide as sinon.SinonStub;
          const update = KnockApiV1.prototype
            .updateGuideGroup as sinon.SinonStub;
          sinon.assert.callOrder(upsert, update);
          sinon.assert.calledWith(
            update,
            sinon.match(({ flags }) => flags.branch === "my-branch"),
            "default",
            changedGroups.default,
          );
          expect(fs.readJsonSync(groupsPath)).to.deep.equal(changedGroups);
          expect(ctx.stdout).to.contain(
            "Successfully pushed 1 guide group(s) to `my-branch` branch",
          );
        });
    });

    describe("with --all and a groups.json that matches Knock", () => {
      beforeEach(() => {
        fs.outputJsonSync(
          path.resolve(guidesDir, "welcome-modal", GUIDE_JSON),
          {
            name: "Welcome",
          },
        );
        fs.outputJsonSync(groupsPath, pulledGroups);
      });

      setup()
        .stdout()
        .command(["guide push", "--all", "--guides-dir", "guides"])
        .it("sends no guide group update", (ctx) => {
          sinon.assert.notCalled(
            KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
          );
          expect(ctx.stdout).to.contain("default (unchanged)");
        });
    });

    describe("with --all and no groups.json", () => {
      beforeEach(() => {
        fs.outputJsonSync(
          path.resolve(guidesDir, "welcome-modal", GUIDE_JSON),
          {
            name: "Welcome",
          },
        );
      });

      setup()
        .stdout()
        .command(["guide push", "--all", "--guides-dir", "guides"])
        .it("pushes only the guides", () => {
          sinon.assert.notCalled(
            KnockApiV1.prototype.getGuideGroup as sinon.SinonStub,
          );
        });
    });

    describe("with a single guide key", () => {
      beforeEach(() => {
        fs.outputJsonSync(
          path.resolve(guidesDir, "welcome-modal", GUIDE_JSON),
          {
            name: "Welcome",
          },
        );
        fs.outputJsonSync(groupsPath, changedGroups);
      });

      setup()
        .stdout()
        .do(() => process.chdir(guidesDir))
        .command(["guide push", "welcome-modal"])
        .it("leaves guide groups alone", () => {
          sinon.assert.notCalled(
            KnockApiV1.prototype.getGuideGroup as sinon.SinonStub,
          );
        });
    });

    describe("with --groups-only", () => {
      const fileWithExtraKeys = {
        default: {
          display_sequence: {
            unthrottled: ["welcome-modal", "not-promoted"],
            throttled: ["changelog-banner", "onboarding-tour"],
          },
        },
      };

      beforeEach(() => {
        fs.outputJsonSync(groupsPath, fileWithExtraKeys);
      });

      setup()
        .stdout()
        .stderr()
        .command([
          "guide push",
          "--all",
          "--groups-only",
          "--guides-dir",
          "guides",
          "--environment",
          "production",
        ])
        .it(
          "skips the guides, drops unknown keys with a warning, and keeps the file",
          (ctx) => {
            sinon.assert.notCalled(
              KnockApiV1.prototype.upsertGuide as sinon.SinonStub,
            );
            sinon.assert.calledWith(
              KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
              sinon.match(({ flags }) => flags.environment === "production"),
              "default",
              {
                display_sequence: {
                  unthrottled: ["welcome-modal"],
                  throttled: ["changelog-banner", "onboarding-tour"],
                },
              },
            );
            expect(ctx.stderr).to.contain("not-promoted");
            expect(fs.readJsonSync(groupsPath)).to.deep.equal(
              fileWithExtraKeys,
            );
          },
        );
    });

    describe("with --groups-only and no groups.json", () => {
      beforeEach(() => fs.ensureDirSync(guidesDir));

      setup()
        .stdout()
        .command([
          "guide push",
          "--all",
          "--groups-only",
          "--guides-dir",
          "guides",
        ])
        .catch((error) =>
          expect(error.message).to.contain("No groups.json found"),
        )
        .it("errors");
    });

    describe("with --groups-only but no --all", () => {
      setup()
        .stdout()
        .command(["guide push", "--groups-only"])
        .exit(2)
        .it("exits 2");
    });

    describe("with --groups-only and --commit", () => {
      setup()
        .stdout()
        .command(["guide push", "--all", "--groups-only", "--commit"])
        .exit(2)
        .it("exits 2");
    });

    describe("with --commit", () => {
      beforeEach(() => {
        fs.outputJsonSync(
          path.resolve(guidesDir, "welcome-modal", GUIDE_JSON),
          { name: "Welcome" },
        );
        fs.outputJsonSync(groupsPath, changedGroups);
      });

      setup()
        .stdout()
        .command(["guide push", "--all", "--guides-dir", "guides", "--commit"])
        .it("says guide group changes are not committed", (ctx) => {
          expect(ctx.stdout).to.contain(
            "Guide group changes apply right away and are not committed.",
          );
        });
    });

    describe("with an empty groups.json", () => {
      beforeEach(() => fs.outputJsonSync(groupsPath, {}));

      setup()
        .stdout()
        .command([
          "guide push",
          "--all",
          "--groups-only",
          "--guides-dir",
          "guides",
        ])
        .it("keeps the file", () => {
          expect(fs.readJsonSync(groupsPath)).to.deep.equal({});
        });
    });

    describe("when none of the guides in groups.json are in the environment", () => {
      const file = {
        default: {
          display_interval: { unit: "minutes", value: 30 },
          display_sequence: {
            unthrottled: ["other-a"],
            throttled: ["other-b"],
          },
        },
      };

      beforeEach(() => fs.outputJsonSync(groupsPath, file));

      setup()
        .stdout()
        .stderr()
        .command([
          "guide push",
          "--all",
          "--groups-only",
          "--guides-dir",
          "guides",
        ])
        .it("pushes the other fields and leaves the order alone", (ctx) => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
            sinon.match.any,
            "default",
            { display_interval: { unit: "minutes", value: 30 } },
          );
          expect(ctx.stderr).to.contain("display sequence was not pushed");
          expect(fs.readJsonSync(groupsPath)).to.deep.equal(file);
        });
    });

    describe("with an invalid groups.json", () => {
      beforeEach(() => {
        fs.outputJsonSync(
          path.resolve(guidesDir, "welcome-modal", GUIDE_JSON),
          {
            name: "Welcome",
          },
        );
        fs.outputJsonSync(groupsPath, {
          default: {
            display_interval: { unit: "months", value: 1 },
          },
        });
      });

      setup()
        .stdout()
        .command(["guide push", "--all", "--guides-dir", "guides"])
        .catch((error) => {
          expect(error.message).to.contain('`default`: "display_interval"');
          expect(error.message).to.contain(groupsPath);
        })
        .it("errors before pushing any guide", () => {
          sinon.assert.notCalled(
            KnockApiV1.prototype.upsertGuide as sinon.SinonStub,
          );
        });
    });

    describe("when the API rejects a guide group", () => {
      beforeEach(() => {
        fs.outputJsonSync(groupsPath, changedGroups);
      });

      setup(undefined, errorResp(422, "must be an http or https URL"))
        .stdout()
        .command([
          "guide push",
          "--all",
          "--groups-only",
          "--guides-dir",
          "guides",
        ])
        .catch((error) => {
          expect(error.message).to.contain(
            "guide group `default`: must be an http or https URL",
          );
          expect(error.message).to.contain(groupsPath);
        })
        .it("errors with the file path and leaves the file", () => {
          expect(fs.readJsonSync(groupsPath)).to.deep.equal(changedGroups);
        });
    });
  });
});
