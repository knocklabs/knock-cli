import { expect } from "chai";

import * as CustomFlags from "@/lib/helpers/flag";

describe("lib/helpers/flag", () => {
  describe("shouldReadBranchFile", () => {
    it("is true when neither --environment nor --branch is set", () => {
      expect(CustomFlags.shouldReadBranchFile({ force: true })).to.equal(true);
    });

    it("is false when either or both are set", () => {
      const environment = "production";
      const branch = "my-branch";

      for (const flags of [
        { environment },
        { branch },
        { environment, branch },
        // For example, `--environment "$KNOCK_ENV"` with the variable unset.
        { environment: "" },
      ]) {
        expect(CustomFlags.shouldReadBranchFile(flags)).to.equal(false);
      }
    });
  });
});
