import enquirer from "enquirer";
import { isEqual } from "lodash";
import * as sinon from "sinon";

import { factory, useBranchFile } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect, test } from "../../support/oclif-test";

const commitWith = (...args: string[]) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
      stub.resolves(factory.resp({ data: "success" })),
    )
    .stdout()
    .command(["commit", "-m", "wip", "--force", ...args]);

const expectScope = (scope: { environment?: string; branch?: string }) => {
  const stub = KnockApiV1.prototype.commitAllChanges as sinon.SinonStub;
  sinon.assert.calledOnce(stub);
  const { environment, branch } = stub.firstCall.args[0].flags;
  expect({ environment, branch }).to.eql({
    environment: undefined,
    branch: undefined,
    ...scope,
  });
};

describe("commands/commit/index", () => {
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
      stub.resolves(factory.resp({ data: "success" })),
    )
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.onFirstCall().resolves({ input: "y" }),
    )
    .stdout()
    .command(["commit", "-m", "commit all the changes!"])
    .it("commits against the account default environment", (ctx) => {
      sinon.assert.calledWith(
        KnockApiV1.prototype.commitAllChanges as any,
        sinon.match(({ flags }) =>
          isEqual(flags, {
            "service-token": "valid-token",
            "commit-message": "commit all the changes!",
          }),
        ),
      );
      expect(ctx.stdout).to.contain("account default environment");
    });

  describe("given a branch flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
        stub.resolves(factory.resp({ data: "success" })),
      )
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.onFirstCall().resolves({ input: "y" }),
      )
      .stdout()
      .command([
        "commit",
        "-m",
        "commit all the changes!",
        "--branch",
        "my-feature-branch-123",
      ])
      .it("calls apiV1 commitAllChanges with expected props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.commitAllChanges as any,
          sinon.match(({ flags }) =>
            isEqual(flags, {
              "service-token": "valid-token",
              branch: "my-feature-branch-123",
              "commit-message": "commit all the changes!",
            }),
          ),
        );
      });
  });

  describe("given a resource-type flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
        stub.resolves(factory.resp({ data: "success" })),
      )
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.onFirstCall().resolves({ input: "y" }),
      )
      .stdout()
      .command([
        "commit",
        "-m",
        "commit workflows only",
        "--resource-type",
        "workflow",
      ])
      .it("calls apiV1 commitAllChanges with resource-type in props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.commitAllChanges as any,
          sinon.match(({ flags }) =>
            isEqual(flags, {
              "service-token": "valid-token",
              "commit-message": "commit workflows only",
              "resource-type": "workflow",
            }),
          ),
        );
      });
  });

  describe("given resource-type and resource-id flags", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
        stub.resolves(factory.resp({ data: "success" })),
      )
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.onFirstCall().resolves({ input: "y" }),
      )
      .stdout()
      .command([
        "commit",
        "-m",
        "commit specific workflow",
        "--resource-type",
        "workflow",
        "--resource-id",
        "my-workflow-key",
      ])
      .it(
        "calls apiV1 commitAllChanges with resource-type and resource-id in props",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.commitAllChanges as any,
            sinon.match(({ flags }) =>
              isEqual(flags, {
                "service-token": "valid-token",
                "commit-message": "commit specific workflow",
                "resource-type": "workflow",
                "resource-id": "my-workflow-key",
              }),
            ),
          );
        },
      );
  });

  describe("given resource-id without resource-type", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .stderr()
      .command(["commit", "--resource-id", "my-workflow-key", "--force"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given resource-type flag with force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
        stub.resolves(factory.resp({ data: "success" })),
      )
      .stdout()
      .command(["commit", "--resource-type", "workflow", "--force"])
      .it("displays resource-specific success message", (ctx) => {
        expect(ctx.stdout).to.contain("workflow");
      });
  });

  describe("given resource-type and resource-id flags with force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
        stub.resolves(factory.resp({ data: "success" })),
      )
      .stdout()
      .command([
        "commit",
        "--resource-type",
        "email_layout",
        "--resource-id",
        "default",
        "--force",
      ])
      .it("displays resource-specific success message", (ctx) => {
        expect(ctx.stdout).to.contain("email_layout");
        expect(ctx.stdout).to.contain("default");
      });
  });

  describe("given allow-empty flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
        stub.resolves(factory.resp({ data: "success" })),
      )
      .stdout()
      .command([
        "commit",
        "--resource-type",
        "workflow",
        "--resource-id",
        "my-workflow-key",
        "--allow-empty",
        "-m",
        "Empty touch",
        "--force",
      ])
      .it("calls apiV1 commitAllChanges with allow-empty in props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.commitAllChanges as any,
          sinon.match(({ flags }) =>
            isEqual(flags, {
              "service-token": "valid-token",
              "commit-message": "Empty touch",
              "resource-type": "workflow",
              "resource-id": "my-workflow-key",
              "allow-empty": true,
              force: true,
            }),
          ),
        );
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .stderr()
      .command(["commit", "--allow-empty", "--force"])
      .exit(2)
      .it(
        "exits when allow-empty is used without resource-type and resource-id",
      );

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .stderr()
      .command([
        "commit",
        "--allow-empty",
        "--resource-type",
        "workflow",
        "--force",
      ])
      .exit(2)
      .it("exits when allow-empty is used without resource-id");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .stderr()
      .command([
        "commit",
        "--allow-empty",
        "--resource-type",
        "audience",
        "--resource-id",
        "my-audience",
        "--force",
      ])
      .exit(2)
      .it("exits when allow-empty is used with audience resource type");

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "commitAllChanges", (stub) =>
        stub.resolves(factory.resp({ data: "success" })),
      )
      .stdout()
      .command([
        "commit",
        "--resource-type",
        "translation",
        "--resource-id",
        "es/courses~tenant",
        "--allow-empty",
        "--force",
      ])
      .it("passes translation resource-id through to commitAllChanges", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.commitAllChanges as any,
          sinon.match(({ flags }) =>
            isEqual(flags["resource-id"], "es/courses~tenant"),
          ),
        );
      });
  });

  describe("given a .knockbranch file", () => {
    describe("with a branch and an environment", () => {
      useBranchFile("prod-branch\nproduction\n");

      commitWith().it("uses both when neither flag is typed", () => {
        expectScope({ environment: "production", branch: "prod-branch" });
      });

      commitWith("--environment=development").it(
        "ignores the file given another environment",
        () => expectScope({ environment: "development" }),
      );

      commitWith("--environment=production").it(
        "ignores the file given the same environment",
        () => expectScope({ environment: "production" }),
      );

      commitWith("--environment=development", "--branch=dev-branch").it(
        "ignores the file given both flags",
        () => expectScope({ environment: "development", branch: "dev-branch" }),
      );

      commitWith("--branch=dev-branch").it(
        "ignores the file's environment given a branch",
        () => expectScope({ branch: "dev-branch" }),
      );
    });

    describe("with only a branch", () => {
      useBranchFile("dev-branch\n");

      commitWith().it("uses the branch, and no environment", () => {
        expectScope({ branch: "dev-branch" });
      });
    });

    describe("with no active branch", () => {
      useBranchFile("");

      commitWith().it("uses neither", () => expectScope({}));
    });

    describe("with malformed content", () => {
      useBranchFile("not a slug\n");

      commitWith()
        .catch(/is not a valid \.knockbranch file/)
        .it("refuses to guess the branch", () => {
          sinon.assert.notCalled(
            KnockApiV1.prototype.commitAllChanges as sinon.SinonStub,
          );
        });

      commitWith("--environment=development").it(
        "doesn't read the file when a flag is typed",
        () => expectScope({ environment: "development" }),
      );
    });
  });
});
