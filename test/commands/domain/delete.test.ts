import enquirer from "enquirer";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { terminal } from "@/lib/helpers/ux";

import { expect, test } from "../../support/oclif-test";

const HOSTNAME = "preferences.example.com";

const deleteStub = () => KnockApiV1.prototype.deleteDomain as sinon.SinonStub;

const withStub = test
  .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
  .stub(KnockApiV1.prototype, "deleteDomain", (stub) =>
    stub.resolves(factory.resp({ status: 204, data: "" })),
  );

describe("commands/domain/delete", () => {
  withStub
    .stdout()
    .command(["domain delete", HOSTNAME, "--force"])
    .it("deletes the domain", (ctx) => {
      sinon.assert.calledWith(deleteStub(), HOSTNAME);
      expect(ctx.stdout).to.contain(`Deleted domain \`${HOSTNAME}\``);
    });

  withStub
    .stdout()
    .command(["domain delete", HOSTNAME, "--force", "--json"])
    .it("returns the deleted hostname with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout)).to.eql({
        domain: HOSTNAME,
        deleted: true,
      });
    });

  withStub
    .stub(terminal, "isInteractive", (stub) => stub.returns(true))
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.resolves({ input: true }),
    )
    .stdout()
    .command(["domain delete", HOSTNAME])
    .it("deletes the domain once confirmed", () => {
      sinon.assert.calledOnce(deleteStub());
    });

  withStub
    .stub(terminal, "isInteractive", (stub) => stub.returns(true))
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.resolves({ input: false }),
    )
    .stdout()
    .command(["domain delete", HOSTNAME])
    .catch(/Delete cancelled/)
    .it("does not delete the domain when declined", () => {
      sinon.assert.notCalled(deleteStub());
    });

  withStub
    .stub(terminal, "isInteractive", (stub) => stub.returns(false))
    .stdout()
    .command(["domain delete", HOSTNAME])
    .catch(/Pass --force/)
    .it("asks for --force when it can't prompt", () => {
      sinon.assert.notCalled(deleteStub());
    });

  withStub
    .stdout()
    .command(["domain delete", HOSTNAME, "--json"])
    .it("asks for --force with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout).error.message).to.contain("Pass --force");
      sinon.assert.notCalled(deleteStub());
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "deleteDomain", (stub) =>
      stub.resolves(
        factory.resp({
          status: 422,
          statusText: "Unprocessable Entity",
          data: {
            code: "domain_in_use",
            message:
              "Domain is active in an environment, possibly in another project. Remove it from every environment first.",
          },
        }),
      ),
    )
    .stdout()
    .command(["domain delete", HOSTNAME, "--force"])
    .catch((error) => {
      expect(error.message).to.contain("Domain is active in an environment");
      expect(error.message).to.contain(
        `knock domain update ${HOSTNAME} --active-in none`,
      );
    })
    .it("says how to free a domain that's in use");

  for (const hostname of ["", "  "]) {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(KnockApiV1.prototype, "deleteDomain", (stub) => stub.resolves())
      .command(["domain delete", hostname, "--force"])
      .catch(/Value must not be empty/)
      .it(`does not make a request given "${hostname}" as the hostname`, () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.deleteDomain as sinon.SinonStub,
        );
      });
  }
});
