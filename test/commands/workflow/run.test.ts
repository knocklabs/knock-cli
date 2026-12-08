import { expect, test } from "@oclif/test";
import enquirer from "enquirer";
import { isEqual } from "lodash";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

const setupWithStub = (attrs = {}) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "runWorkflow", (stub) =>
      stub.resolves(factory.resp(attrs)),
    )
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.onFirstCall().resolves({ input: "y" }),
    );

describe("commands/workflow/run", () => {
  describe("given no workflow key arg", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command(["workflow run"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no recipients flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command(["workflow run", "workflow-x"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given the workflow key arg, the environment flag and the recipient flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipient",
        "user1",
      ])
      .it(
        "calls apiV1 runWorkflow with expected props (recipient as a string)",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.runWorkflow as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, {
                  workflowKey: "workflow-x",
                }) &&
                isEqual(flags, {
                  "service-token": "valid-token",

                  environment: "staging",
                  recipients: ["user1"],
                }),
            ),
          );
        },
      );
  });

  describe("given the workflow key arg, the environment flag and the recipient flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipient",
        "alice,barry",
      ])
      .it(
        "calls apiV1 runWorkflow with expected props (recipient as a list of string)",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.runWorkflow as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, {
                  workflowKey: "workflow-x",
                }) &&
                isEqual(flags, {
                  "service-token": "valid-token",

                  environment: "staging",
                  recipients: ["alice", "barry"],
                }),
            ),
          );
        },
      );
  });

  describe("given the workflow key arg, the environment flag and the recipient flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipient",
        '{"id": "user1"}',
      ])
      .it(
        "calls apiV1 runWorkflow with expected props (recipient as a JSON",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.runWorkflow as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, {
                  workflowKey: "workflow-x",
                }) &&
                isEqual(flags, {
                  "service-token": "valid-token",

                  environment: "staging",
                  recipients: [{ id: "user1" }],
                }),
            ),
          );
        },
      );
  });

  describe("given the workflow key arg, the environment flag and the recipient flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipient",
        '[{"id": "alice"}, {"id": "object-1", "collection": "project-1"}]',
      ])
      .it(
        "calls apiV1 runWorkflow with expected props (recipient as a list of JSON)",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.runWorkflow as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, {
                  workflowKey: "workflow-x",
                }) &&
                isEqual(flags, {
                  "service-token": "valid-token",

                  environment: "staging",
                  recipients: [
                    {
                      id: "alice",
                    },
                    {
                      id: "object-1",
                      collection: "project-1",
                    },
                  ],
                }),
            ),
          );
        },
      );
  });

  describe("given the workflow key arg, the environment flag and the recipients flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipient",
        '["alice",{"id": "object-1", "collection": "projects"}, {"id": "bruce"}]',
      ])
      .it(
        "calls apiV1 runWorkflow with expected props, (recipient as a list containing JSON + ID's)",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.runWorkflow as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, {
                  workflowKey: "workflow-x",
                }) &&
                isEqual(flags, {
                  "service-token": "valid-token",

                  environment: "staging",
                  recipients: [
                    "alice",
                    { id: "object-1", collection: "projects" },
                    { id: "bruce" },
                  ],
                }),
            ),
          );
        },
      );
  });

  describe("given the workflow key arg, the environment flag and the recipients flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipient",
        "alice",
        "--actor",
        "bruce",
      ])
      .it(
        "calls apiV1 runWorkflow with expected props, (actor as a string)",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.runWorkflow as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, {
                  workflowKey: "workflow-x",
                }) &&
                isEqual(flags, {
                  "service-token": "valid-token",

                  environment: "staging",
                  recipients: ["alice"],
                  actor: "bruce",
                }),
            ),
          );
        },
      );
  });

  describe("given the workflow key arg, the environment flag and the recipients flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipient",
        "alice",
        "--actor",
        '{"id": "object-1", "collection": "projects"}',
      ])
      .it(
        "calls apiV1 runWorkflow with expected props, (actor as a JSON)",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.runWorkflow as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, {
                  workflowKey: "workflow-x",
                }) &&
                isEqual(flags, {
                  "service-token": "valid-token",

                  environment: "staging",
                  recipients: ["alice"],
                  actor: { id: "object-1", collection: "projects" },
                }),
            ),
          );
        },
      );
  });

  describe("given a numeric recipient id and a numeric actor id", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipients",
        "12",
        "--actor",
        "34",
      ])
      .it("sends the ids as strings", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",

                environment: "staging",
                recipients: ["12"],
                actor: "34",
              }),
          ),
        );
      });
  });

  describe("given comma separated numeric recipient ids", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipients",
        "12,13",
      ])
      .it("sends the ids as strings", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",

                environment: "staging",
                recipients: ["12", "13"],
              }),
          ),
        );
      });
  });

  describe("given numeric ids wrapped as JSON strings", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipients",
        '["12"]',
        "--actor",
        '"34"',
      ])
      .it("sends the ids as strings", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",

                environment: "staging",
                recipients: ["12"],
                actor: "34",
              }),
          ),
        );
      });
  });

  describe("given a quoted recipient id with commas", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipients",
        '"user,with,commas"',
      ])
      .it("keeps the id whole", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(({ flags }) =>
            isEqual(flags.recipients, ["user,with,commas"]),
          ),
        );
      });
  });

  describe("given numeric ids inside JSON references", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--environment",
        "staging",
        "--recipients",
        "[12, 13]",
        "--actor",
        '{"id": 34, "collection": "projects"}',
      ])
      .it("sends the ids as strings", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(
            ({ flags }) =>
              isEqual(flags.recipients, ["12", "13"]) &&
              isEqual(flags.actor, { id: "34", collection: "projects" }),
          ),
        );
      });
  });

  describe("given a branch flag", () => {
    setupWithStub({ data: { workflow: factory.workflow() } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--recipients",
        "alice",
        "--branch",
        "my-feature-branch-123",
      ])
      .it("calls apiV1 runWorkflow with expected params", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                branch: "my-feature-branch-123",
                recipients: ["alice"],
              }),
          ),
        );
      });
  });

  describe("given a sandbox-mode flag", () => {
    setupWithStub({ data: { workflow_run_id: "run-123" } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--recipients",
        "alice",
        "--sandbox-mode",
      ])
      .it("calls apiV1 runWorkflow with expected props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                recipients: ["alice"],
                "sandbox-mode": true,
              }),
          ),
        );
      });
  });

  describe("given skip-delay flag", () => {
    setupWithStub({ data: { workflow_run_id: "run-123" } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--recipients",
        "alice",
        "--skip-delay",
      ])
      .it("calls apiV1 runWorkflow with expected props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                recipients: ["alice"],
                "skip-delay": true,
              }),
          ),
        );
      });
  });

  describe("given cancellation-key and step-id flags", () => {
    setupWithStub({ data: { workflow_run_id: "run-123" } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--recipients",
        "alice",
        "--cancellation-key",
        "order-123",
        "--step-id",
        "0195ad5e-7c8f-7b3a-9d12-4f6e8a9b0c1d",
      ])
      .it("calls apiV1 runWorkflow with expected props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.runWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "workflow-x",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                recipients: ["alice"],
                "cancellation-key": "order-123",
                "step-id": "0195ad5e-7c8f-7b3a-9d12-4f6e8a9b0c1d",
              }),
          ),
        );
      });
  });

  describe("given a step-id flag that is not a UUID", () => {
    setupWithStub({ data: { workflow_run_id: "run-123" } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--recipients",
        "alice",
        "--step-id",
        "email_1",
      ])
      .catch((error) =>
        expect(error.message).to.match(/email_1 is not a valid UUID/),
      )
      .it("rejects the flag without calling the API", () => {
        sinon.assert.notCalled(KnockApiV1.prototype.runWorkflow as any);
      });
  });

  describe("given an empty cancellation-key flag", () => {
    setupWithStub({ data: { workflow_run_id: "run-123" } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--recipients",
        "alice",
        "--cancellation-key",
        "",
      ])
      .catch((error) =>
        expect(error.message).to.match(/Value must not be empty/),
      )
      .it("rejects the flag without calling the API", () => {
        sinon.assert.notCalled(KnockApiV1.prototype.runWorkflow as any);
      });
  });

  describe("given a --json flag", () => {
    setupWithStub({ data: { workflow_run_id: "run-123" } })
      .stdout()
      .command([
        "workflow run",
        "workflow-x",
        "--recipients",
        "alice",
        "--json",
      ])
      .it("prints the API response as JSON", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.eql({ workflow_run_id: "run-123" });
      });
  });
});
