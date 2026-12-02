import * as path from "node:path";

import { Config } from "@oclif/core";
import { expect, test } from "@oclif/test";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { ApiError } from "@/lib/helpers/error";
import { GUIDE_GROUP_JSON } from "@/lib/marshal/guide-group";

const whoami = {
  account_name: "Collab.io",
  account_slug: "collab-io",
  service_token_name: "My cool token",
};

const localGuideGroup = {
  key: "default",
  display_interval: { unit: "minutes", value: 30 },
  preview_url: "https://app.example.com/preview",
  display_sequence: {
    unthrottled: ["welcome-modal"],
    throttled: ["changelog-banner", "onboarding-tour"],
  },
  __readonly: { name: "Default" },
};

const remoteGuideGroup = factory.guideGroup({
  display_interval: { unit: "minutes", value: 30 },
  display_sequence: {
    unthrottled: ["welcome-modal"],
    throttled: ["changelog-banner", "onboarding-tour"],
  },
});

// What Knock holds before the push: same guides, different interval and order.
const priorRemoteGuideGroup = factory.guideGroup({
  display_interval: { unit: "hours", value: 1 },
  display_sequence: {
    unthrottled: ["welcome-modal"],
    throttled: ["onboarding-tour", "changelog-banner"],
  },
});

const setupWithStub = (
  resp = factory.resp({ data: { guide_group: remoteGuideGroup } }),
  getResp = factory.resp({ data: priorRemoteGuideGroup }),
) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "whoami", (stub) =>
      stub.resolves(factory.resp({ data: whoami })),
    )
    .stub(KnockApiV1.prototype, "getGuideGroup", (stub) =>
      stub.resolves(getResp),
    )
    .stub(KnockApiV1.prototype, "updateGuideGroup", (stub) =>
      stub.resolves(resp),
    );

const currCwd = process.cwd();

describe("commands/guide-group/push", () => {
  // Load the CLI before tests change cwd, so oclif keeps using src/.
  before(async () => {
    await Config.load(process.cwd());
  });

  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
  });
  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  describe("given a guide group directory for the key", () => {
    const jsonPath = path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON);

    beforeEach(() => {
      fs.outputJsonSync(jsonPath, localGuideGroup);
      process.chdir(sandboxDir);
    });

    setupWithStub()
      .stdout()
      .command(["guide-group push", "default", "--environment", "staging"])
      .it("sends only the writable fields and rewrites the file", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
          sinon.match(({ flags }) => flags.environment === "staging"),
          "default",
          {
            display_interval: { unit: "minutes", value: 30 },
            preview_url: "https://app.example.com/preview",
            display_sequence: {
              unthrottled: ["welcome-modal"],
              throttled: ["changelog-banner", "onboarding-tour"],
            },
          },
        );

        expect(fs.readJsonSync(jsonPath)).to.deep.equal(localGuideGroup);
        expect(ctx.stdout).to.contain(
          "Successfully pushed 1 guide group(s) to `staging` environment",
        );
      });
  });

  describe("given a file that leaves out fields", () => {
    beforeEach(() => {
      fs.outputJsonSync(path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON), {
        key: "default",
        display_interval: null,
      });
      process.chdir(sandboxDir);
    });

    setupWithStub()
      .stdout()
      .command(["guide-group push", "default"])
      .it("sends null to clear, and leaves out missing fields", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
          sinon.match.any,
          "default",
          { display_interval: null },
        );
      });
  });

  describe("given run inside the guide group directory", () => {
    beforeEach(() => {
      fs.outputJsonSync(
        path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON),
        localGuideGroup,
      );
      process.chdir(path.resolve(sandboxDir, "default"));
    });

    setupWithStub()
      .stdout()
      .command(["guide-group push"])
      .it("infers the key from the directory", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
          sinon.match.any,
          "default",
          sinon.match.object,
        );
      });
  });

  describe("given --all with a guide groups directory", () => {
    beforeEach(() => {
      fs.outputJsonSync(
        path.resolve(sandboxDir, "guide-groups", "default", GUIDE_GROUP_JSON),
        localGuideGroup,
      );
      fs.ensureDirSync(path.resolve(sandboxDir, "guide-groups", "not-a-group"));
      process.chdir(sandboxDir);
    });

    setupWithStub()
      .stdout()
      .command([
        "guide-group push",
        "--all",
        "--guide-groups-dir",
        "guide-groups",
        "--branch",
        "my-branch",
      ])
      .it("pushes each guide group directory", (ctx) => {
        const stub = KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub;
        sinon.assert.calledOnce(stub);
        sinon.assert.calledWith(
          stub,
          sinon.match(({ flags }) => flags.branch === "my-branch"),
          "default",
          sinon.match.object,
        );
        expect(ctx.stdout).to.contain("`my-branch` branch");
      });
  });

  describe("given a malformed display sequence", () => {
    beforeEach(() => {
      fs.outputJsonSync(path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON), {
        display_interval: { unit: "months", value: 0 },
        display_sequence: { unthrottled: ["a"], throttled: ["a"] },
      });
      process.chdir(sandboxDir);
    });

    setupWithStub()
      .stdout()
      .command(["guide-group push", "default"])
      .catch((error) => {
        expect(error.message).to.contain('"display_interval" must be null');
        expect(error.message).to.contain(
          '"display_sequence" lists guides more than once: a',
        );
      })
      .it("errors before sending anything", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
        );
      });
  });

  describe("given the API rejects the update", () => {
    const jsonPath = path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON);

    beforeEach(() => {
      fs.outputJsonSync(jsonPath, localGuideGroup);
      process.chdir(sandboxDir);
    });

    setupWithStub(
      factory.resp({
        status: 422,
        statusText: "Unprocessable Entity",
        data: {
          code: "invalid_params",
          message: "One or more parameters are invalid",
          status: 422,
          type: "invalid_request_error",
          errors: [
            {
              field: "display_sequence.throttled",
              message:
                "includes guides that don't exist or are archived: onboarding-tour",
              type: "not_found",
            },
          ],
        },
      }),
    )
      .stdout()
      .command(["guide-group push", "default", "--environment", "production"])
      .catch((error) => {
        expect(error.message).to.contain(jsonPath);
        expect(error.message).to.contain("onboarding-tour");
      })
      .it("errors with the file path and leaves the file as it was", () => {
        expect(fs.readJsonSync(jsonPath)).to.deep.equal(localGuideGroup);
      });
  });

  describe("given a file that matches what Knock has", () => {
    beforeEach(() => {
      fs.outputJsonSync(
        path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON),
        localGuideGroup,
      );
      process.chdir(sandboxDir);
    });

    setupWithStub(undefined, factory.resp({ data: remoteGuideGroup }))
      .stdout()
      .command(["guide-group push", "default"])
      .it("does not send an update", (ctx) => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
        );
        expect(ctx.stdout).to.contain("default (unchanged)");
      });
  });

  describe("given guide keys the environment doesn't have", () => {
    const jsonPath = path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON);
    const fileWithExtraKeys = {
      ...localGuideGroup,
      display_sequence: {
        unthrottled: ["welcome-modal", "new-in-dev"],
        throttled: ["archived-guide", "changelog-banner", "onboarding-tour"],
      },
    };

    beforeEach(() => {
      fs.outputJsonSync(jsonPath, fileWithExtraKeys);
      process.chdir(sandboxDir);
    });

    setupWithStub()
      .stdout()
      .stderr()
      .command(["guide-group push", "default", "--environment", "staging"])
      .it("skips them with a warning and keeps the local file", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.updateGuideGroup as sinon.SinonStub,
          sinon.match.any,
          "default",
          sinon.match({
            display_sequence: {
              unthrottled: ["welcome-modal"],
              throttled: ["changelog-banner", "onboarding-tour"],
            },
          }),
        );
        expect(ctx.stderr).to.contain("new-in-dev, archived-guide");
        expect(fs.readJsonSync(jsonPath)).to.deep.equal(fileWithExtraKeys);
      });
  });

  describe("given --all with an empty guide groups directory", () => {
    beforeEach(() => {
      fs.ensureDirSync(path.resolve(sandboxDir, "guide-groups"));
      process.chdir(sandboxDir);
    });

    setupWithStub()
      .stdout()
      .command([
        "guide-group push",
        "--all",
        "--guide-groups-dir",
        "guide-groups",
      ])
      .it("does nothing", (ctx) => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.getGuideGroup as sinon.SinonStub,
        );
        expect(ctx.stdout).to.contain("nothing to push");
      });
  });

  describe("given the token can't read guide groups", () => {
    beforeEach(() => {
      fs.outputJsonSync(
        path.resolve(sandboxDir, "default", GUIDE_GROUP_JSON),
        localGuideGroup,
      );
      process.chdir(sandboxDir);
    });

    setupWithStub(
      undefined,
      factory.resp({
        status: 403,
        statusText: "Forbidden",
        data: {
          code: "forbidden",
          message: "Insufficient permissions",
          status: 403,
          type: "authorization_error",
        },
      }),
    )
      .stdout()
      .command(["guide-group push", "default"])
      .catch((error) => {
        expect(error).to.be.instanceOf(ApiError);
        expect((error as ApiError).status).to.equal(403);
      })
      .it("throws an ApiError that bulk push can skip");
  });

  describe("given no guide group directory", () => {
    beforeEach(() => {
      process.chdir(sandboxDir);
    });

    setupWithStub()
      .stdout()
      .command(["guide-group push", "default"])
      .catch((error) =>
        expect(error.message).to.contain(
          "Cannot locate a guide group directory",
        ),
      )
      .it("errors");
  });

  describe("given both a key and --all", () => {
    setupWithStub()
      .stdout()
      .command(["guide-group push", "default", "--all"])
      .catch((error) =>
        expect(error.message).to.contain("cannot also be provided"),
      )
      .it("errors");
  });
});
