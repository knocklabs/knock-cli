import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { SigningKeyData } from "@/lib/marshal/signing-key";

import { expect, test } from "../../support/oclif-test";

const signingKey: SigningKeyData = {
  id: "0b1d6f0e-3f0b-4f0a-9d5c-1f2e3d4c5b6a",
  created_at: "2026-12-28T00:00:00Z",
};

const withStub = test
  .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
  .stub(KnockApiV1.prototype, "listSigningKeys", (stub) =>
    stub.resolves(
      factory.resp({
        data: { entries: [signingKey], page_info: factory.pageInfo() },
      }),
    ),
  );

describe("commands/signing-key/list", () => {
  withStub
    .stdout()
    .command(["signing-key list", "--environment", "staging"])
    .it("shows the environment's signing key", (ctx) => {
      sinon.assert.calledWith(
        KnockApiV1.prototype.listSigningKeys as sinon.SinonStub,
        sinon.match({ flags: { environment: "staging" } }),
      );
      expect(ctx.stdout).to.contain("Showing 1 signing key in `staging`");
      expect(ctx.stdout).to.contain(signingKey.id);
    });

  withStub
    .stdout()
    .command(["signing-key list", "--json"])
    .it("returns the response with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout).entries).to.eql([signingKey]);
    });
});
