import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 runWorkflow", () => {
  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("sends cancellation_key and step_id in the request body", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/workflows/new-comment/run", {
        recipients: ["alice"],
        cancellation_key: "order-123",
        step_id: "0195ad5e-7c8f-7b3a-9d12-4f6e8a9b0c1d",
        settings: { skip_delay: true },
      })
      .query({ environment: "development" })
      .reply(200, { workflow_run_id: "run-123" });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    const resp = await apiV1.runWorkflow(
      factory.props({
        args: { workflowKey: "new-comment" },
        flags: {
          environment: "development",
          recipients: ["alice"],
          "cancellation-key": "order-123",
          "step-id": "0195ad5e-7c8f-7b3a-9d12-4f6e8a9b0c1d",
          "skip-delay": true,
        },
      }),
    );

    expect(scope.isDone()).to.equal(true);
    expect(resp.data).to.eql({ workflow_run_id: "run-123" });
  });

  it("omits cancellation_key and step_id when the flags are not set", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/workflows/new-comment/run", { recipients: ["alice"] })
      .query({ environment: "development" })
      .reply(200, { workflow_run_id: "run-123" });

    const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
    await apiV1.runWorkflow(
      factory.props({
        args: { workflowKey: "new-comment" },
        flags: { environment: "development", recipients: ["alice"] },
      }),
    );

    expect(scope.isDone()).to.equal(true);
  });
});
