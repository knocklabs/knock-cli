import enquirer from "enquirer";
import * as sinon from "sinon";

import {
  promptOrThrow,
  promptToConfirm,
  terminal,
  UnansweredPromptError,
} from "@/lib/helpers/ux";

import { expect } from "../../support/oclif-test";

// What a call rejected with, if it did.
const errorFrom = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
};

describe("lib/helpers/ux", () => {
  describe("promptOrThrow", () => {
    const question = { type: "input", name: "name", message: "Name" };
    let promptStub: sinon.SinonStub;

    beforeEach(() => {
      promptStub = sinon.stub(enquirer.prototype, "prompt");
    });

    afterEach(() => {
      promptStub.restore();
    });

    it("returns the answers and stops listening for the exit", async () => {
      const listeners = process.listenerCount("beforeExit");
      promptStub.resolves({ name: "Welcome" });

      expect(await promptOrThrow("--name", question)).to.eql({
        name: "Welcome",
      });
      expect(process.listenerCount("beforeExit")).to.equal(listeners);
    });

    it("passes on an error from a canceled prompt", async () => {
      promptStub.rejects(new Error("canceled"));
      const error = await errorFrom(promptOrThrow("--name", question));
      expect(error?.message).to.equal("canceled");
    });

    it("throws, naming the flag, when node would exit with the prompt unanswered", async () => {
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      promptStub.returns(new Promise(() => {}));
      const result = errorFrom(promptOrThrow("--name", question));
      process.emit("beforeExit", 0);

      const error = await result;
      expect(error).to.be.instanceOf(UnansweredPromptError);
      expect(error?.message).to.include("Pass --name to skip it");
    });
  });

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

    it("throws when the prompt goes unanswered", async () => {
      // eslint-disable-next-line @typescript-eslint/no-empty-function
      promptStub.returns(new Promise(() => {}));
      const result = errorFrom(promptToConfirm("Continue?"));
      process.emit("beforeExit", 0);
      expect((await result)?.message).to.include("Pass --force to skip it");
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
