import enquirer from "enquirer";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { terminal } from "@/lib/helpers/ux";

import { expect, test } from "../../support/oclif-test";

const ID = "0b1d6f0e-3f0b-4f0a-9d5c-1f2e3d4c5b6a";

const revokeStub = () => KnockApiV1.prototype.revokeApiKey as sinon.SinonStub;

const withStub = test
  .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
  .stub(KnockApiV1.prototype, "revokeApiKey", (stub) =>
    stub.resolves(factory.resp({ status: 204, data: "" })),
  );

describe("commands/api-key/revoke", () => {
  withStub
    .stdout()
    .command(["api-key revoke", ID, "--environment", "staging", "--force"])
    .it("revokes the key", (ctx) => {
      sinon.assert.calledWith(
        revokeStub(),
        sinon.match({ args: { id: ID }, flags: { environment: "staging" } }),
      );
      expect(ctx.stdout).to.contain(`Revoked API key \`${ID}\` in \`staging\``);
    });

  withStub
    .stdout()
    .command(["api-key revoke", ID, "--force", "--json"])
    .it("returns the revoked id with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout)).to.eql({ id: ID, revoked: true });
    });

  withStub
    .stub(terminal, "isInteractive", (stub) => stub.returns(true))
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.resolves({ input: true }),
    )
    .stdout()
    .command(["api-key revoke", ID])
    .it("revokes the key once confirmed", () => {
      sinon.assert.calledOnce(revokeStub());
    });

  withStub
    .stub(terminal, "isInteractive", (stub) => stub.returns(true))
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.resolves({ input: false }),
    )
    .stdout()
    .command(["api-key revoke", ID])
    .catch(/Revoke cancelled/)
    .it("does not revoke the key when declined", () => {
      sinon.assert.notCalled(revokeStub());
    });

  withStub
    .stub(terminal, "isInteractive", (stub) => stub.returns(false))
    .stdout()
    .command(["api-key revoke", ID])
    .catch(/Pass --force/)
    .it("asks for --force when it can't prompt", () => {
      sinon.assert.notCalled(revokeStub());
    });

  withStub
    .stdout()
    .command(["api-key revoke", ID, "--json"])
    .it("asks for --force with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout).error.message).to.contain("Pass --force");
      sinon.assert.notCalled(revokeStub());
    });

  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .command(["api-key revoke", "--force"])
    .exit(2)
    .it("requires an id");
});
