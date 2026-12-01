import { expect } from "@oclif/test";
import enquirer from "enquirer";
import * as sinon from "sinon";

import { promptToConfirm, terminal } from "@/lib/helpers/ux";

describe("lib/helpers/ux", () => {
  describe("promptToConfirm", () => {
    let promptStub: sinon.SinonStub;
    let interactiveStub: sinon.SinonStub;

    beforeEach(() => {
      promptStub = sinon.stub(enquirer.prototype, "prompt");
      interactiveStub = sinon.stub(terminal, "isInteractive");
    });

    afterEach(() => {
      promptStub.restore();
      interactiveStub.restore();
    });

    it("returns the answer", async () => {
      promptStub.resolves({ input: true });
      expect(await promptToConfirm("Continue?")).to.equal(true);
    });

    it("prompts without a terminal when requireInteractive is not set", async () => {
      interactiveStub.returns(false);
      promptStub.resolves({ input: false });
      expect(await promptToConfirm("Continue?")).to.equal(false);
      sinon.assert.calledOnce(promptStub);
    });

    describe("with requireInteractive", () => {
      it("prompts in an interactive terminal", async () => {
        interactiveStub.returns(true);
        promptStub.resolves({ input: true });
        expect(
          await promptToConfirm("Continue?", { requireInteractive: true }),
        ).to.equal(true);
      });

      it("throws a clear error without prompting when there is no interactive terminal", async () => {
        interactiveStub.returns(false);

        let error: Error | undefined;
        try {
          await promptToConfirm("Continue?", { requireInteractive: true });
        } catch (error_) {
          error = error_ as Error;
        }

        expect(error?.message).to.include("Pass --force to skip it");
        sinon.assert.notCalled(promptStub);
      });
    });
  });
});
