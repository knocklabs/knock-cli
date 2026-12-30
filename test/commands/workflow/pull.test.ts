import * as path from "node:path";

import enquirer from "enquirer";
import * as fs from "fs-extra";
import { isEqual } from "lodash";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { WorkflowData } from "@/lib/marshal/workflow";

import { expect, test } from "../../support/oclif-test";

const currCwd = process.cwd();

const setupWithGetWorkflowStub = (workflowAttrs = {}) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "getWorkflow", (stub) =>
      stub.resolves(
        factory.resp({
          data: factory.workflow(workflowAttrs),
        }),
      ),
    )
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.onFirstCall().resolves({ input: "y" }),
    );

const setupWithListWorkflowsStub = (
  ...manyWorkflowAttrs: Partial<WorkflowData>[]
) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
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
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.onFirstCall().resolves({ input: "y" }),
    );

describe("commands/workflow/pull", () => {
  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
    process.chdir(sandboxDir);
  });
  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  describe("given a workflow key arg", () => {
    setupWithGetWorkflowStub({ key: "workflow-x" })
      .stdout()
      .command(["workflow pull", "workflow-x"])
      .it("calls apiV1 getWorkflow with an annotate param", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",

                annotate: true,
              }),
          ),
        );
      });

    setupWithGetWorkflowStub({ key: "workflow-y" })
      .stdout()
      .command(["workflow pull", "workflow-y"])
      .it("writes a workflow dir to the file system", () => {
        const exists = fs.pathExistsSync(
          path.resolve(sandboxDir, "workflow-y", "workflow.json"),
        );

        expect(exists).to.equal(true);
      });
  });

  describe("given a --all flag", () => {
    setupWithListWorkflowsStub({ key: "workflow-a" }, { key: "workflow-bar" })
      .stdout()
      .command(["workflow pull", "--all", "--workflows-dir", "./workflows"])
      .it("calls apiV1 listWorkflows with an annotate param", () => {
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

                annotate: true,
                limit: 100,
              }),
          ),
        );
      });

    setupWithListWorkflowsStub(
      { key: "workflow-foo" },
      { key: "workflow-two" },
      { key: "workflow-c" },
    )
      .stdout()
      .command(["workflow pull", "--all", "--workflows-dir", "./workflows"])
      .it(
        "writes a workflows dir to the file system, with individual workflow dirs inside",
        () => {
          const path1 = path.resolve(sandboxDir, "workflows", "workflow-foo");
          expect(fs.pathExistsSync(path1)).to.equal(true);

          const path2 = path.resolve(sandboxDir, "workflows", "workflow-two");
          expect(fs.pathExistsSync(path2)).to.equal(true);

          const path3 = path.resolve(sandboxDir, "workflows", "workflow-c");
          expect(fs.pathExistsSync(path3)).to.equal(true);
        },
      );
  });

  describe("given a branch flag", () => {
    setupWithGetWorkflowStub({ key: "workflow-x" })
      .stdout()
      .command([
        "workflow pull",
        "workflow-x",
        "--branch",
        "my-feature-branch-123",
      ])
      .it("calls apiV1 getWorkflow with expected params", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                branch: "my-feature-branch-123",
                annotate: true,
              }),
          ),
        );
      });
  });

  describe("given both a workflow key arg and a --all flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["workflow pull", "workflow-x", "--all"])
      .catch(
        "workflowKey arg `workflow-x` cannot also be provided when using --all",
      )
      .it("throws an error");
  });

  describe("with knock.json config", () => {
    setupWithListWorkflowsStub({ key: "workflow-a" })
      .stdout()
      .do(() => {
        // Create knock.json with knockDir config
        const configPath = path.resolve(sandboxDir, "knock.json");
        fs.writeJsonSync(configPath, { knockDir: "my-resources" });

        // Create the workflows directory
        fs.ensureDirSync(path.resolve(sandboxDir, "my-resources", "workflows"));
      })
      .command(["workflow pull", "--all", "--force"])
      .it("uses workflows directory from knock.json knockDir", () => {
        // Verify resources were pulled to the config directory
        const workflowPath = path.resolve(
          sandboxDir,
          "my-resources",
          "workflows",
          "workflow-a",
        );
        expect(fs.pathExistsSync(workflowPath)).to.equal(true);
      });
  });

  describe("with knock.json and --workflows-dir flag", () => {
    setupWithListWorkflowsStub({ key: "workflow-a" })
      .stdout()
      .do(() => {
        // Create knock.json with knockDir config
        const configPath = path.resolve(sandboxDir, "knock.json");
        fs.writeJsonSync(configPath, { knockDir: "config-resources" });
      })
      .command([
        "workflow pull",
        "--all",
        "--workflows-dir",
        "flag-workflows",
        "--force",
      ])
      .it("flag takes precedence over knock.json", () => {
        // Verify it used the flag value, not the config
        const flagPath = path.resolve(
          sandboxDir,
          "flag-workflows",
          "workflow-a",
        );
        expect(fs.pathExistsSync(flagPath)).to.equal(true);

        // Verify config-resources was NOT used
        const configPath = path.resolve(
          sandboxDir,
          "config-resources",
          "workflows",
          "workflow-a",
        );
        expect(fs.pathExistsSync(configPath)).to.equal(false);
      });
  });

  describe("with include and exclude lists in knock.json", () => {
    setupWithListWorkflowsStub(
      { key: "foo" },
      { key: "onboarding-welcome" },
      { key: "onboarding-legacy" },
      { key: "billing" },
    )
      .stdout()
      .do(() => {
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
          workflows: {
            include: ["foo", "onboarding-*"],
            exclude: ["onboarding-legacy"],
          },
        });

        // A local copy of an excluded workflow, which pull must leave alone.
        fs.outputJsonSync(
          path.resolve(sandboxDir, "knock/workflows/billing/workflow.json"),
          { name: "Local billing" },
        );
      })
      .command(["workflow pull", "--all", "--force"])
      .it("pulls only kept keys and leaves filtered local dirs alone", () => {
        const workflowsDir = path.resolve(sandboxDir, "knock", "workflows");

        expect(fs.readdirSync(workflowsDir).sort()).to.eql([
          "billing",
          "foo",
          "onboarding-welcome",
        ]);
        expect(
          fs.readJsonSync(path.resolve(workflowsDir, "billing/workflow.json")),
        ).to.eql({ name: "Local billing" });
      });
  });

  describe("with an exclude list in knock.json and a workflow key arg", () => {
    setupWithGetWorkflowStub({ key: "foo" })
      .stdout()
      .do(() => {
        fs.writeJsonSync(path.resolve(sandboxDir, "knock.json"), {
          knockDir: "knock",
          workflows: { exclude: ["foo"] },
        });
      })
      .command(["workflow pull", "foo", "--force"])
      .it("still pulls the named workflow", () => {
        const workflowPath = path.resolve(sandboxDir, "knock/workflows/foo");
        expect(fs.pathExistsSync(workflowPath)).to.equal(true);
      });
  });
});
