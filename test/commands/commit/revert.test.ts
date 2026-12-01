import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import enquirer from "enquirer";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { terminal } from "@/lib/helpers/ux";

const COMMIT_ID = "3e4b8a9a-1f2c-4d5e-8f90-123456789abc";
const NEW_COMMIT_ID = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

describe("commands/commit/revert", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  describe("given no id arg", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["commit revert", "--environment", "development"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given no environment flag", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .command(["commit revert", COMMIT_ID])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given an id and --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "revertCommit", (stub) =>
        stub.resolves(
          factory.resp({
            data: { commit: factory.commit({ id: NEW_COMMIT_ID }) },
          }),
        ),
      )
      .stdout()
      .command([
        "commit revert",
        COMMIT_ID,
        "--environment",
        "development",
        "--force",
      ])
      .it("calls apiV1 revertCommit and prints the new commit id", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.revertCommit as sinon.SinonStub,
          sinon.match(
            ({ args, flags }) =>
              args.id === COMMIT_ID &&
              flags.environment === "development" &&
              flags.branch === undefined,
          ),
        );
        expect(ctx.stdout).to.contain(
          `Successfully reverted commit \`${COMMIT_ID}\` in \`development\` environment`,
        );
        expect(ctx.stdout).to.contain(`New commit id: ${NEW_COMMIT_ID}`);
      });
  });

  describe("given a branch", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "revertCommit", (stub) =>
        stub.resolves(
          factory.resp({
            data: { commit: factory.commit({ id: NEW_COMMIT_ID }) },
          }),
        ),
      )
      .stdout()
      .command([
        "commit revert",
        COMMIT_ID,
        "--environment",
        "development",
        "--branch",
        "my-feature-branch-123",
        "--force",
      ])
      .it("passes the branch and names it in the output", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.revertCommit as sinon.SinonStub,
          sinon.match(({ flags }) => flags.branch === "my-feature-branch-123"),
        );
        expect(ctx.stdout).to.contain("`my-feature-branch-123` branch");
      });
  });

  describe("given --json", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "revertCommit", (stub) =>
        stub.resolves(
          factory.resp({ data: { commit: { id: NEW_COMMIT_ID } } }),
        ),
      )
      .stdout()
      .command([
        "commit revert",
        COMMIT_ID,
        "--environment",
        "development",
        "--force",
        "--json",
      ])
      .it("prints the response", (ctx) => {
        expect(JSON.parse(ctx.stdout)).to.deep.equal({
          commit: { id: NEW_COMMIT_ID },
        });
      });
  });

  describe("given --json without --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "revertCommit", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stdout()
      .command([
        "commit revert",
        COMMIT_ID,
        "--environment",
        "development",
        "--json",
      ])
      .it("does not make the request", (ctx) => {
        const parsed = JSON.parse(ctx.stdout);
        expect(parsed.error.oclif.exit).to.equal(2);
        sinon.assert.notCalled(
          KnockApiV1.prototype.revertCommit as sinon.SinonStub,
        );
      });
  });

  describe("given no interactive terminal and no --force", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "revertCommit", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(false))
      .stdout()
      .command(["commit revert", COMMIT_ID, "--environment", "development"])
      .catch(/not an interactive terminal\. Pass --force/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.revertCommit as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is accepted", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "revertCommit", (stub) =>
        stub.resolves(
          factory.resp({ data: { commit: { id: NEW_COMMIT_ID } } }),
        ),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: true }),
      )
      .stdout()
      .command(["commit revert", COMMIT_ID, "--environment", "development"])
      .it("warns about uncommitted changes and makes the request", () => {
        const [{ message }] = (enquirer.prototype.prompt as sinon.SinonStub)
          .firstCall.args;
        expect(message).to.contain("discards any uncommitted changes");
        expect(message).to.contain("development environment or a branch");
        sinon.assert.calledOnce(
          KnockApiV1.prototype.revertCommit as sinon.SinonStub,
        );
      });
  });

  describe("given the confirmation prompt is declined", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "revertCommit", (stub) =>
        stub.resolves(factory.resp({ data: {} })),
      )
      .stub(terminal, "isInteractive", (stub) => stub.returns(true))
      .stub(enquirer.prototype, "prompt", (stub) =>
        stub.resolves({ input: false }),
      )
      .stdout()
      .command(["commit revert", COMMIT_ID, "--environment", "development"])
      .catch(/Revert cancelled/)
      .it("does not make the request", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.revertCommit as sinon.SinonStub,
        );
      });
  });

  describe("given the request fails", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "revertCommit", (stub) =>
        stub.resolves(
          factory.resp({
            status: 422,
            data: {
              message:
                "This request can be processed for the development environment only",
            },
          }),
        ),
      )
      .stdout()
      .command([
        "commit revert",
        COMMIT_ID,
        "--environment",
        "production",
        "--force",
      ])
      .catch(/development environment only/)
      .it("throws an error");
  });
});
