import * as path from "node:path";

import KnockMgmt from "@knocklabs/mgmt";
import { Config } from "@oclif/core";
import enquirer from "enquirer";
import * as fs from "fs-extra";
import { isEqual } from "lodash";
import * as sinon from "sinon";

import { factory, useBranchFile } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { AudienceData } from "@/lib/marshal/audience";
import { EmailLayoutData } from "@/lib/marshal/email-layout";
import { GuideData } from "@/lib/marshal/guide";
import { MessageTypeData } from "@/lib/marshal/message-type";
import { PartialData } from "@/lib/marshal/partial";
import { TranslationData } from "@/lib/marshal/translation";
import { WorkflowData } from "@/lib/marshal/workflow";

import { expect, test } from "../support/oclif-test";

const currCwd = process.cwd();

// Helper to create async iterator from array
function createAsyncIterator<T>(items: T[]): AsyncIterable<T> {
  return {
    [Symbol.asyncIterator]: async function* () {
      for (const item of items) {
        yield item;
      }
    },
  };
}

const setupWithListStubs = (
  manyLayoutsAttrs: Partial<EmailLayoutData>[],
  manyPartialsAttrs: Partial<PartialData>[],
  manyTranslationsAttrs: Partial<TranslationData>[],
  manyWorkflowAttrs: Partial<WorkflowData>[],
  manyMessageTypeAttrs: Partial<MessageTypeData>[],
  manyGuideAttrs: Partial<GuideData>[],
  manyAudienceAttrs: Partial<AudienceData>[] = [],
  // eslint-disable-next-line max-params
) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "whoami", (stub) =>
      stub.resolves(factory.resp({ data: factory.whoami() })),
    )
    .stub(KnockMgmt.Audiences.prototype, "list", (stub) =>
      stub.returns(
        createAsyncIterator(
          manyAudienceAttrs.map((attrs) => factory.audience(attrs)),
        ),
      ),
    )
    .stub(KnockApiV1.prototype, "listEmailLayouts", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: manyLayoutsAttrs.map((attrs) =>
              factory.emailLayout(attrs),
            ),
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(KnockApiV1.prototype, "listPartials", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: manyPartialsAttrs.map((attrs) => factory.partial(attrs)),
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(KnockApiV1.prototype, "listTranslations", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: manyTranslationsAttrs.map((attrs) =>
              factory.translation(attrs),
            ),
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(KnockApiV1.prototype, "listWorkflows", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: manyWorkflowAttrs.map((attrs) => factory.workflow(attrs)),
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(KnockApiV1.prototype, "listMessageTypes", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: manyMessageTypeAttrs.map((attrs) =>
              factory.messageType(attrs),
            ),
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(KnockApiV1.prototype, "listGuides", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: manyGuideAttrs.map((attrs) => factory.guide(attrs)),
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(KnockMgmt.Goals.prototype, "list", (stub) =>
      stub.returns(createAsyncIterator([])),
    )
    .stub(KnockMgmt.PreferenceCategories.prototype, "list", (stub) =>
      stub.resolves({
        entries: [
          {
            name: "alerts",
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-01T00:00:00Z",
          },
          {
            name: "retired",
            archived_at: "2026-12-02T00:00:00Z",
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-02T00:00:00Z",
          },
        ],
      }),
    )
    .stub(KnockMgmt.Tags.prototype, "list", (stub) =>
      stub.resolves({
        entries: [
          {
            name: "billing",
            description: "Billing workflows",
            color: "#3B82F6",
            created_at: "2026-12-01T00:00:00Z",
            updated_at: "2026-12-01T00:00:00Z",
          },
        ],
      }),
    )
    .stub(KnockApiV1.prototype, "listGuideGroups", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: [factory.guideGroup()],
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(KnockApiV1.prototype, "listReusableRequests", (stub) =>
      stub.resolves(
        factory.resp({
          data: {
            entries: [],
            page_info: factory.pageInfo(),
          },
        }),
      ),
    )
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.onFirstCall().resolves({ input: "y" }),
    );

// Lists the resource dirs in a subdir of the pulled knock dir, skipping files
// such as groups.json.
const lsResourceDirs = (subdir: string) =>
  fs
    .readdirSync(path.resolve(sandboxDir, "my-resources", subdir))
    .filter((name) => !name.endsWith(".json"))
    .sort();

describe("commands/pull", () => {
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

  describe("without environment flag", () => {
    setupWithListStubs(
      [{ key: "messages" }, { key: "transactional" }],
      [{ key: "partial-a" }, { key: "partial-b" }],
      [{ locale_code: "en" }, { locale_code: "es-MX" }],
      [{ key: "workflow-a" }, { key: "workflow-bar" }],
      [{ key: "message-type-a" }, { key: "message-type-b" }],
      [{ key: "guide-a" }, { key: "guide-b" }],
    )
      .stdout()
      .command(["pull", "--knock-dir", "."])
      .it(
        "calls apiV1 to list resources in the account default environment",
        () => {
          assertApiV1ListFunctionsCalled();
          sinon.assert.calledOnce(KnockMgmt.Goals.prototype.list as any);
          sinon.assert.calledOnce(KnockMgmt.Tags.prototype.list as any);
          sinon.assert.calledOnce(
            KnockMgmt.PreferenceCategories.prototype.list as any,
          );
          sinon.assert.calledOnce(enquirer.prototype.prompt as any);
        },
      );
  });

  describe("with broadcasts in the environment", () => {
    setupWithListStubs([], [], [], [], [], [])
      .stub(KnockApiV1.prototype, "listBroadcasts", (stub) =>
        stub.resolves(
          factory.resp({
            data: {
              entries: [factory.broadcast()],
              page_info: factory.pageInfo(),
            },
          }),
        ),
      )
      .stdout()
      .command(["pull", "--knock-dir", "."])
      .it("does not pull broadcasts", () => {
        sinon.assert.notCalled(KnockApiV1.prototype.listBroadcasts as any);
        expect(fs.pathExistsSync(path.resolve(sandboxDir, "broadcasts"))).to.be
          .false;
      });
  });

  describe("with environment flag", () => {
    setupWithListStubs(
      [{ key: "messages" }, { key: "transactional" }],
      [{ key: "partial-a" }, { key: "partial-b" }],
      [{ locale_code: "en" }, { locale_code: "es-MX" }],
      [{ key: "workflow-a" }, { key: "workflow-bar" }],
      [{ key: "message-type-a" }, { key: "message-type-b" }],
      [{ key: "guide-a" }, { key: "guide-b" }],
    )
      .stdout()
      .command(["pull", "--knock-dir", ".", "--environment", "staging"])
      .it("calls apiV1 to list resources in the given environment", () => {
        assertApiV1ListFunctionsCalled({ environment: "staging" });
        sinon.assert.calledOnce(enquirer.prototype.prompt as any);
      });
  });

  describe("with branch flag", () => {
    setupWithListStubs(
      [{ key: "messages" }, { key: "transactional" }],
      [{ key: "partial-a" }, { key: "partial-b" }],
      [{ locale_code: "en" }, { locale_code: "es-MX" }],
      [{ key: "workflow-a" }, { key: "workflow-bar" }],
      [{ key: "message-type-a" }, { key: "message-type-b" }],
      [{ key: "guide-a" }, { key: "guide-b" }],
    )
      .stdout()
      .command([
        "pull",
        "--knock-dir",
        ".",
        "--branch",
        "my-feature-branch-123",
      ])
      .it("calls apiV1 to list resources in the given branch", () => {
        assertApiV1ListFunctionsCalled({
          branch: "my-feature-branch-123",
        });
        sinon.assert.calledOnce(enquirer.prototype.prompt as any);
      });
  });

  describe("with a .knockbranch file", () => {
    useBranchFile("prod-branch\nproduction\n");

    setupWithListStubs(
      [{ key: "messages" }],
      [{ key: "partial-a" }],
      [{ locale_code: "en" }],
      [{ key: "workflow-a" }],
      [{ key: "message-type-a" }],
      [{ key: "guide-a" }],
    )
      .stdout()
      .command(["pull", "--knock-dir", sandboxDir])
      .it("passes its branch and environment on to each resource", () => {
        assertApiV1ListFunctionsCalled({
          environment: "production",
          branch: "prod-branch",
        });
        // Goals aren't branched, so they only get the environment.
        sinon.assert.calledWith(
          KnockMgmt.Goals.prototype.list as any,
          sinon.match({ environment: "production" }),
        );
      });
  });

  describe("with hide-uncommitted-changes flag", () => {
    setupWithListStubs(
      [{ key: "messages" }, { key: "transactional" }],
      [{ key: "partial-a" }, { key: "partial-b" }],
      [{ locale_code: "en" }, { locale_code: "es-MX" }],
      [{ key: "workflow-a" }, { key: "workflow-bar" }],
      [{ key: "message-type-a" }, { key: "message-type-b" }],
      [{ key: "guide-a" }, { key: "guide-b" }],
    )
      .stdout()
      .command(["pull", "--knock-dir", ".", "--hide-uncommitted-changes"])
      .it(
        "calls apiV1 to list resources with uncommitted changes hidden",
        () => {
          assertApiV1ListFunctionsCalled({ "hide-uncommitted-changes": true });
          sinon.assert.calledOnce(enquirer.prototype.prompt as any);
        },
      );
  });

  describe("with service-token flag", () => {
    setupWithListStubs(
      [{ key: "messages" }, { key: "transactional" }],
      [{ key: "partial-a" }, { key: "partial-b" }],
      [{ locale_code: "en" }, { locale_code: "es-MX" }],
      [{ key: "workflow-a" }, { key: "workflow-bar" }],
      [{ key: "message-type-a" }, { key: "message-type-b" }],
      [{ key: "guide-a" }, { key: "guide-b" }],
    )
      .env({ KNOCK_SERVICE_TOKEN: null })
      .stdout()
      .command(["pull", "--knock-dir", ".", "--service-token=token123"])
      .it("calls apiV1 to list resources using the given service token", () => {
        assertApiV1ListFunctionsCalled({ "service-token": "token123" });
        sinon.assert.calledOnce(enquirer.prototype.prompt as any);
      });
  });

  describe("with force flag", () => {
    setupWithListStubs(
      [{ key: "messages" }, { key: "transactional" }],
      [{ key: "partial-a" }, { key: "partial-b" }],
      [{ locale_code: "en" }, { locale_code: "es-MX" }],
      [{ key: "workflow-a" }, { key: "workflow-bar" }],
      [{ key: "message-type-a" }, { key: "message-type-b" }],
      [{ key: "guide-a" }, { key: "guide-b" }],
    )
      .stdout()
      .command(["pull", "--knock-dir", ".", "--force"])
      .it("skips the confirmation prompt", () => {
        assertApiV1ListFunctionsCalled();
        sinon.assert.notCalled(enquirer.prototype.prompt as any);
      });
  });

  setupWithListStubs(
    [{ key: "layout1" }, { key: "layout2" }],
    [{ key: "partial1" }, { key: "partial2" }],
    [{ locale_code: "en" }, { locale_code: "es-MX" }],
    [{ key: "workflow1" }, { key: "workflow2" }],
    [{ key: "message-type1" }, { key: "message-type2" }],
    [{ key: "guide1" }, { key: "guide2" }],
  )
    .stdout()
    .command(["pull", "--knock-dir", "resources"])
    .it(
      "writes directories to the file system, with individual dirs inside",
      () => {
        const path1 = path.resolve(
          sandboxDir,
          "resources",
          "layouts",
          "layout1",
        );
        expect(fs.pathExistsSync(path1)).to.equal(true);

        const path2 = path.resolve(
          sandboxDir,
          "resources",
          "layouts",
          "layout2",
        );
        expect(fs.pathExistsSync(path2)).to.equal(true);

        const path3 = path.resolve(
          sandboxDir,
          "resources",
          "partials",
          "partial1",
        );
        expect(fs.pathExistsSync(path3)).to.equal(true);

        const path4 = path.resolve(
          sandboxDir,
          "resources",
          "partials",
          "partial2",
        );
        expect(fs.pathExistsSync(path4)).to.equal(true);

        const path5 = path.resolve(
          sandboxDir,
          "resources",
          "translations",
          "en",
        );
        expect(fs.pathExistsSync(path5)).to.equal(true);

        const path6 = path.resolve(
          sandboxDir,
          "resources",
          "translations",
          "es-MX",
        );
        expect(fs.pathExistsSync(path6)).to.equal(true);

        const path7 = path.resolve(
          sandboxDir,
          "resources",
          "workflows",
          "workflow1",
        );
        expect(fs.pathExistsSync(path7)).to.equal(true);

        const path8 = path.resolve(
          sandboxDir,
          "resources",
          "workflows",
          "workflow2",
        );
        expect(fs.pathExistsSync(path8)).to.equal(true);

        const path9 = path.resolve(
          sandboxDir,
          "resources",
          "message-types",
          "message-type1",
        );
        expect(fs.pathExistsSync(path9)).to.equal(true);

        const path10 = path.resolve(
          sandboxDir,
          "resources",
          "message-types",
          "message-type2",
        );
        expect(fs.pathExistsSync(path10)).to.equal(true);

        const path11 = path.resolve(
          sandboxDir,
          "resources",
          "guides",
          "guide1",
        );
        expect(fs.pathExistsSync(path11)).to.equal(true);

        const path12 = path.resolve(
          sandboxDir,
          "resources",
          "guides",
          "guide2",
        );
        expect(fs.pathExistsSync(path12)).to.equal(true);

        const path13 = path.resolve(
          sandboxDir,
          "resources",
          "guides",
          "groups.json",
        );
        expect(fs.pathExistsSync(path13)).to.equal(true);

        const tagsJson = path.resolve(
          sandboxDir,
          "resources",
          "config",
          "tags.json",
        );
        expect(fs.readJsonSync(tagsJson)).to.eql({
          billing: { description: "Billing workflows", color: "#3B82F6" },
        });

        const categoriesJson = path.resolve(
          sandboxDir,
          "resources",
          "config",
          "preference_categories.json",
        );
        expect(fs.readJsonSync(categoriesJson)).to.eql(["alerts"]);
      },
    );

  describe("when listing tags is forbidden", () => {
    setupWithListStubs([], [], [], [{ key: "workflow-a" }], [], [])
      .do(() =>
        (KnockMgmt.Tags.prototype.list as sinon.SinonStub).rejects(
          new KnockMgmt.APIError(
            403,
            { code: "forbidden", message: "Missing tags:read" },
            "403 Missing tags:read",
            new Headers(),
          ),
        ),
      )
      .stderr()
      .stdout()
      .command(["pull", "--knock-dir", ".", "--force"])
      .it("warns, skips tags and pulls the other resources", (ctx) => {
        expect(ctx.stderr).to.contain("Skipping tags.json");
        expect(
          fs.pathExistsSync(path.resolve(sandboxDir, "config", "tags.json")),
        ).to.be.false;
        expect(
          fs.pathExistsSync(
            path.resolve(sandboxDir, "workflows", "workflow-a"),
          ),
        ).to.be.true;
      });

    setupWithListStubs([], [], [], [{ key: "workflow-a" }], [], [])
      .do(() =>
        (KnockMgmt.Tags.prototype.list as sinon.SinonStub).rejects(
          new KnockMgmt.APIError(403, undefined, undefined, new Headers()),
        ),
      )
      .stderr()
      .stdout()
      .command(["pull", "--knock-dir", ".", "--force"])
      .it("skips tags when the 403 has no JSON body", (ctx) => {
        expect(ctx.stderr).to.contain("Skipping tags.json");
        expect(
          fs.pathExistsSync(
            path.resolve(sandboxDir, "workflows", "workflow-a"),
          ),
        ).to.be.true;
      });
  });

  describe("with knock.json config", () => {
    setupWithListStubs(
      [{ key: "messages" }],
      [{ key: "partial-a" }],
      [{ locale_code: "en" }],
      [{ key: "workflow-a" }],
      [{ key: "message-type-a" }],
      [{ key: "guide-a" }],
    )
      .stdout()
      .do(() => {
        // Create knock.json with knockDir config
        const configPath = path.resolve(sandboxDir, "knock.json");
        fs.writeJsonSync(configPath, { knockDir: "my-resources" });

        // Create the knock directory
        fs.ensureDirSync(path.resolve(sandboxDir, "my-resources"));
      })
      .command(["pull", "--force"])
      .it("uses knock directory from knock.json", () => {
        // Verify resources were pulled
        const workflowsPath = path.resolve(
          sandboxDir,
          "my-resources",
          "workflows",
        );
        expect(fs.pathExistsSync(workflowsPath)).to.equal(true);
      });
  });

  describe("with knock.json in a parent directory", () => {
    setupWithListStubs(
      [{ key: "messages" }],
      [{ key: "partial-a" }],
      [{ locale_code: "en" }],
      [{ key: "workflow-a" }],
      [{ key: "message-type-a" }],
      [{ key: "guide-a" }],
    )
      .stdout()
      .do(() => {
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "my-resources",
        });
        fs.ensureDirSync(path.resolve(sandboxDir, "my-resources"));

        const subDir = path.resolve(sandboxDir, "packages", "app");
        fs.ensureDirSync(subDir);
        process.chdir(subDir);
      })
      .command(["pull", "--force"])
      .it("resolves knockDir against the knock.json directory", () => {
        const workflowsPath = path.resolve(
          sandboxDir,
          "my-resources",
          "workflows",
        );
        expect(fs.pathExistsSync(workflowsPath)).to.equal(true);
      });
  });

  describe("with an exclude list in knock.json", () => {
    setupWithListStubs(
      [{ key: "messages" }],
      [{ key: "partial-a" }],
      [{ locale_code: "en" }],
      [{ key: "workflow-a" }, { key: "foo" }],
      [{ key: "message-type-a" }],
      [{ key: "guide-a" }],
    )
      .stdout()
      .do(() => {
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "my-resources",
          workflows: { exclude: ["foo"] },
        });
        fs.ensureDirSync(path.resolve(sandboxDir, "my-resources"));
      })
      .command(["pull", "--force"])
      .it("does not pull the excluded workflow", () => {
        const workflowsPath = path.resolve(
          sandboxDir,
          "my-resources",
          "workflows",
        );
        expect(fs.readdirSync(workflowsPath)).to.eql(["workflow-a"]);
      });
  });

  describe("with include and exclude lists for other resources in knock.json", () => {
    setupWithListStubs(
      [{ key: "messages" }, { key: "legacy" }],
      [{ key: "partial-a" }, { key: "partial-b" }],
      [{ locale_code: "en" }],
      [{ key: "workflow-a" }],
      [{ key: "banner" }, { key: "modal" }],
      [{ key: "guide-a" }, { key: "guide-b" }],
      [{ key: "audience-a" }, { key: "audience-b" }],
    )
      .stdout()
      .do(() => {
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "my-resources",
          layouts: { include: ["messages"] },
          partials: { exclude: ["partial-b"] },
          "message-types": { exclude: ["modal"] },
          guides: { include: ["guide-*"], exclude: ["guide-b"] },
          audiences: { exclude: ["audience-a"] },
        });
        fs.ensureDirSync(path.resolve(sandboxDir, "my-resources"));
      })
      .command(["pull", "--force"])
      .it("pulls only the kept keys of each resource type", () => {
        expect(lsResourceDirs("layouts")).to.eql(["messages"]);
        expect(lsResourceDirs("partials")).to.eql(["partial-a"]);
        expect(lsResourceDirs("message-types")).to.eql(["banner"]);
        expect(lsResourceDirs("guides")).to.eql(["guide-a"]);
        expect(lsResourceDirs("audiences")).to.eql(["audience-b"]);
      });
  });

  describe("with knock.json and --knock-dir flag", () => {
    setupWithListStubs(
      [{ key: "messages" }],
      [{ key: "partial-a" }],
      [{ locale_code: "en" }],
      [{ key: "workflow-a" }],
      [{ key: "message-type-a" }],
      [{ key: "guide-a" }],
    )
      .stdout()
      .do(() => {
        // Create knock.json with knockDir config
        const configPath = path.resolve(sandboxDir, "knock.json");
        fs.writeJsonSync(configPath, { knockDir: "config-resources" });
      })
      .command(["pull", "--knock-dir", "flag-resources", "--force"])
      .it("flag takes precedence over knock.json", () => {
        // Verify it used the flag value, not the config (flag-resources, not config-resources)
        const flagPath = path.resolve(
          sandboxDir,
          "flag-resources",
          "workflows",
        );
        expect(fs.pathExistsSync(flagPath)).to.equal(true);

        // Verify config-resources was NOT used
        const configPath = path.resolve(
          sandboxDir,
          "config-resources",
          "workflows",
        );
        expect(fs.pathExistsSync(configPath)).to.equal(false);
      });
  });

  describe("without directory flag or knock.json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["pull"])
      .catch((error) =>
        expect(error.message).to.match(/No knock directory specified/),
      )
      .it("throws an error with helpful message");
  });

  describe("without service token", () => {
    test
      .command(["pull", "--knock-dir", "."])
      .exit(2)
      .it("exits with status 2");
  });
});

function assertApiV1ListFunctionsCalled(
  expectedFlags: Record<string, unknown> = {},
) {
  sinon.assert.calledWith(
    KnockApiV1.prototype.listEmailLayouts as any,
    sinon.match(
      ({ args, flags }) =>
        isEqual(args, {}) &&
        isEqual(flags, {
          all: true,
          "layouts-dir": {
            abspath: path.resolve(sandboxDir, "layouts"),
            exists: false,
          },
          "service-token": "valid-token",
          force: true,
          annotate: true,
          limit: 100,
          ...expectedFlags,
        }),
    ),
  );

  sinon.assert.calledWith(
    KnockApiV1.prototype.listPartials as any,
    sinon.match(
      ({ args, flags }) =>
        isEqual(args, {}) &&
        isEqual(flags, {
          all: true,
          "partials-dir": {
            abspath: path.resolve(sandboxDir, "partials"),
            exists: false,
          },
          "service-token": "valid-token",
          force: true,
          annotate: true,
          limit: 100,
          ...expectedFlags,
        }),
    ),
  );

  sinon.assert.calledWith(
    KnockApiV1.prototype.listTranslations as any,
    sinon.match(
      ({ args, flags }) =>
        isEqual(args, {}) &&
        isEqual(flags, {
          all: true,
          "translations-dir": {
            abspath: path.resolve(sandboxDir, "translations"),
            exists: false,
          },
          "service-token": "valid-token",
          force: true,
          limit: 100,
          format: "json",
          ...expectedFlags,
        }),
    ),
  );

  sinon.assert.calledWith(
    KnockApiV1.prototype.listReusableRequests as any,
    sinon.match(
      ({ args, flags }) =>
        isEqual(args, {}) &&
        isEqual(flags, {
          all: true,
          "reusable-requests-dir": {
            abspath: path.resolve(sandboxDir, "reusable-requests"),
            exists: false,
          },
          "service-token": "valid-token",
          force: true,
          annotate: true,
          limit: 100,
          ...expectedFlags,
        }),
    ),
  );

  sinon.assert.calledWith(
    KnockApiV1.prototype.listWorkflows as any,
    sinon.match(
      ({ args, flags }) =>
        isEqual(args, {}) &&
        isEqual(flags, {
          all: true,
          "workflows-dir": {
            abspath: path.resolve(sandboxDir, "workflows"),
            exists: false,
          },
          "service-token": "valid-token",
          force: true,
          annotate: true,
          limit: 100,
          ...expectedFlags,
        }),
    ),
  );
}
