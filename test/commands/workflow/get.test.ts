import { expect, test } from "@oclif/test";
import { isEqual } from "lodash";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

describe("commands/workflow/get", () => {
  const whoami = {
    account_name: "Collab.io",
    account_slug: "collab-io",
    service_token_name: "My cool token",
  };

  describe("given no workflow key arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["workflow get"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given a workflow key arg, and no flags", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getWorkflow", (stub) =>
        stub.resolves(
          factory.resp({
            data: factory.workflow(),
          }),
        ),
      )
      .stdout()
      .command(["workflow get", "foo"])
      .it("calls apiV1 getWorkflow with correct props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "foo",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",
              }),
          ),
        );
      });
  });

  describe("given a workflow with steps, and no environment or branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getWorkflow", (stub) =>
        stub.resolves(
          factory.resp({
            data: factory.workflow({
              key: "foo",
              steps: [factory.channelStep("email")],
            }),
          }),
        ),
      )
      .stub(KnockApiV1.prototype, "getDefaultEnvironmentSlug", (stub) =>
        stub.resolves("development"),
      )
      .stdout()
      .command(["workflow get", "foo"])
      .it("links to the workflow in the default environment", (ctx) => {
        expect(ctx.stdout).to.contain(
          "https://dashboard.knock.app/collab-io/development/workflows/foo",
        );
      });
  });

  describe("given a workflow key arg, and flags", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getWorkflow", (stub) =>
        stub.resolves(
          factory.resp({
            data: factory.workflow(),
          }),
        ),
      )
      .stdout()
      .command([
        "workflow get",
        "foo",
        "--hide-uncommitted-changes",
        "--environment",
        "staging",
      ])
      .it("calls apiV1 getWorkflow with correct props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "foo",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",

                "hide-uncommitted-changes": true,
                environment: "staging",
              }),
          ),
        );
      });
  });

  describe("given a branch flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getWorkflow", (stub) =>
        stub.resolves(
          factory.resp({
            data: factory.workflow(),
          }),
        ),
      )
      .stdout()
      .command(["workflow get", "foo", "--branch", "my-feature-branch-123"])
      .it("calls apiV1 getWorkflow with expected params", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.getWorkflow as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, {
                workflowKey: "foo",
              }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                branch: "my-feature-branch-123",
              }),
          ),
        );
      });
  });

  describe("given a workflow with steps, and no environment", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getDefaultEnvironmentSlug", (stub) =>
        stub.resolves("production"),
      )
      .stub(KnockApiV1.prototype, "getWorkflow", (stub) =>
        stub.resolves(
          factory.resp({
            data: factory.workflow({
              key: "foo",
              steps: [
                {
                  ref: "delay_1",
                  type: "delay",
                  settings: { delay_for: { unit: "seconds", value: 30 } },
                },
              ],
            } as any),
          }),
        ),
      )
      .stdout()
      .command(["workflow get", "foo"])
      .it("links to the workflow in the default environment", (ctx) => {
        expect(ctx.stdout).to.contain("/collab-io/production/workflows/foo");
      });
  });

  describe("given a workflow key that does not exist", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "whoami", (stub) =>
        stub.resolves(factory.resp({ data: whoami })),
      )
      .stub(KnockApiV1.prototype, "getWorkflow", (stub) =>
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
      .command(["workflow get", "foo"])
      .catch("The resource you requested does not exist")
      .it("throws an error for resource not found");
  });
});
