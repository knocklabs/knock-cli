import { Config } from "@oclif/core";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { PartialType } from "@/lib/marshal/partial";

const dummyConfig = new Config({ root: "/path/to/bin" });

describe("lib/api-v1", () => {
  describe("listWorkflows", () => {
    it("omits the environment query param when not supplied", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").resolves(
        factory.resp({
          data: factory.paginatedResp([]),
        }),
      );

      await apiV1.listWorkflows(factory.props());

      sinon.assert.calledWith(stub, "/v1/workflows", { params: {} });
    });

    it("makes a GET request to /v1/workflows with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").returns(
        Promise.resolve({
          status: 200,
          data: {
            entries: [],
            page_info: factory.pageInfo(),
          },
        }),
      );

      const flags = {
        environment: "staging",
        annotate: true,
        "hide-uncommitted-changes": true,
        after: "foo",
        before: "bar",
        limit: 99,
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.listWorkflows(factory.props({ flags }));

      const params = {
        environment: "staging",
        annotate: true,
        hide_uncommitted_changes: true,
        after: "foo",
        before: "bar",
        limit: 99,
      };
      sinon.assert.calledWith(stub, "/v1/workflows", { params });

      stub.restore();
    });
  });

  describe("listAllMessageTypes", () => {
    it("accepts omitted params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const listStub = sinon
        .stub(apiV1.mgmtClient.messageTypes, "list")
        .returns({
          [Symbol.asyncIterator]: async function* () {
            yield factory.messageType({ key: "banner" });
          },
        } as any);

      const messageTypes = await apiV1.listAllMessageTypes();

      sinon.assert.calledOnceWithExactly(listStub);
      sinon.assert.match(messageTypes, [sinon.match({ key: "banner" })]);
    });

    it("prunes an undefined environment from params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const listStub = sinon
        .stub(apiV1.mgmtClient.messageTypes, "list")
        .returns({
          [Symbol.asyncIterator]: async function* () {
            yield factory.messageType({ key: "banner" });
          },
        } as any);

      await apiV1.listAllMessageTypes({
        environment: undefined,
        hide_uncommitted_changes: true,
      });

      sinon.assert.calledOnceWithExactly(listStub, {
        hide_uncommitted_changes: true,
      });
    });
  });

  describe("getWorkflow", () => {
    it("makes a GET request to /v1/workflows/:workflowKey with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").returns(
        Promise.resolve({
          data: factory.workflow(),
        }),
      );

      const args = { workflowKey: "foo" };
      const flags = {
        environment: "staging",
        annotate: true,
        "hide-uncommitted-changes": true,
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.getWorkflow(factory.props({ args, flags }));

      const params = {
        environment: "staging",
        annotate: true,
        hide_uncommitted_changes: true,
      };
      sinon.assert.calledWith(stub, "/v1/workflows/foo", { params });

      stub.restore();
    });
  });

  describe("upsertWorkflow", () => {
    it("makes a PUT request to /v1/workflows/:workflowKey with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: factory.workflow(),
        }),
      );

      const args = { workflowKey: "foo" };
      const flags = {
        environment: "development",
        annotate: true,
        commit: true,
        "commit-message": "wip workflow",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      const workflow = {
        key: "foo",
        name: "New campaign",
      };
      await apiV1.upsertWorkflow(factory.props({ args, flags }), workflow);

      const params = {
        environment: "development",
        annotate: true,
        commit: true,
        commit_message: "wip workflow",
      };
      sinon.assert.calledWith(
        stub,
        "/v1/workflows/foo",
        { workflow },
        { params },
      );

      stub.restore();
    });

    it("makes a PUT request to /v1/workflows/:workflowKey with allow_empty param", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: factory.workflow(),
        }),
      );

      const args = { workflowKey: "foo" };
      const flags = {
        environment: "development",
        annotate: true,
        commit: true,
        "commit-message": "Empty touch",
        "allow-empty": true,
        ...factory.gFlags(),
      };
      const workflow = {
        key: "foo",
        name: "New campaign",
      };
      await apiV1.upsertWorkflow(factory.props({ args, flags }), workflow);

      const params = {
        environment: "development",
        annotate: true,
        commit: true,
        commit_message: "Empty touch",
        allow_empty: true,
      };
      sinon.assert.calledWith(
        stub,
        "/v1/workflows/foo",
        { workflow },
        { params },
      );

      stub.restore();
    });
  });

  describe("validateWorkflow", () => {
    it("makes a PUT request to /v1/workflows/:workflowKey/validate with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: factory.workflow(),
        }),
      );

      const args = { workflowKey: "bar" };
      const flags = {
        environment: "development",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      const workflow = {
        key: "bar",
        name: "New campaign",
      };
      await apiV1.validateWorkflow(factory.props({ args, flags }), workflow);

      const params = {
        environment: "development",
      };
      sinon.assert.calledWith(
        stub,
        "/v1/workflows/bar/validate",
        { workflow },
        { params },
      );

      stub.restore();
    });
  });

  describe("activateWorkflow", () => {
    it("makes a PUT request to /v1/workflows/:workflowKey/activate with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: factory.workflow(),
        }),
      );

      const args = { workflowKey: "baz" };
      const flags = {
        environment: "development",
        status: false,
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.activateWorkflow(factory.props({ args, flags }));

      const params = {
        environment: "development",
        status: false,
      };
      sinon.assert.calledWith(
        stub,
        "/v1/workflows/baz/activate",
        {},
        { params },
      );

      stub.restore();
    });
  });

  describe("schemas", () => {
    it("lists schemas with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").returns(
        Promise.resolve({
          status: 200,
          data: factory.paginatedResp([]),
        }),
      );

      const flags = {
        environment: "development",
        branch: "my-branch",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.listSchemas(factory.props({ flags }), { itemType: "object" });

      sinon.assert.calledWith(stub, "/v1/schemas", {
        params: {
          environment: "development",
          branch: "my-branch",
          item_type: "object",
        },
      });

      stub.restore();
    });

    it("gets one schema with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").returns(
        Promise.resolve({
          status: 200,
          data: { schema: {} },
        }),
      );

      const flags = {
        environment: "development",
        branch: "my-branch",
        ...factory.gFlags(),
      };
      await apiV1.getSchema(factory.props({ flags }), "object", "accounts");

      sinon.assert.calledWith(stub, "/v1/schemas/object", {
        params: {
          environment: "development",
          branch: "my-branch",
          collection: "accounts",
        },
      });

      stub.restore();
    });

    it("upserts one schema with a schema envelope", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          status: 200,
          data: { schema: {} },
        }),
      );

      const flags = {
        environment: "development",
        branch: "my-branch",
        ...factory.gFlags(),
      };
      const schema = {
        item_type: "object" as const,
        collection: "accounts",
        properties: [{ key: "plan", type: "string" }],
      };
      await apiV1.upsertSchema(
        factory.props({ flags }),
        "object",
        schema,
        "accounts",
      );

      sinon.assert.calledWith(
        stub,
        "/v1/schemas/object",
        { schema },
        {
          params: {
            environment: "development",
            branch: "my-branch",
            collection: "accounts",
          },
        },
      );

      stub.restore();
    });
  });

  describe("listCommits", () => {
    it("makes a GET request to /v1/commits with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").returns(
        Promise.resolve({
          status: 200,
          data: {
            entries: [],
            page_info: factory.pageInfo(),
          },
        }),
      );

      const flags = {
        environment: "development",
        promoted: true,
        "promote-group-id": "group-id",
        "promoted-from-environment": "staging",
        since: "2026-01-01T00:00:00Z",
        until: "2026-01-31T00:00:00Z",
        after: "foo",
        limit: 3,
        ...factory.gFlags(),
      };
      await apiV1.listCommits(factory.props({ flags }));

      const params = {
        environment: "development",
        promoted: true,
        promote_group_id: "group-id",
        promoted_from_environment: "staging",
        since: "2026-01-01T00:00:00Z",
        until: "2026-01-31T00:00:00Z",
        after: "foo",
        limit: 3,
      };

      sinon.assert.calledWith(stub, "/v1/commits", { params });

      stub.restore();
    });
  });

  describe("commitAllChanges", () => {
    it("makes a PUT request to /v1/commits with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: { result: "success" },
        }),
      );

      const args = {};
      const flags = {
        environment: "development",
        "commit-message": "latest changes",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.commitAllChanges(factory.props({ args, flags }));

      const params = {
        environment: "development",
        commit_message: "latest changes",
      };
      sinon.assert.calledWith(stub, "/v1/commits", {}, { params });

      stub.restore();
    });

    it("makes a PUT request to /v1/commits with allow_empty param", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: { result: "success" },
        }),
      );

      const args = {};
      const flags = {
        environment: "development",
        "commit-message": "Empty touch",
        "resource-type": "workflow",
        "resource-id": "my-workflow",
        "allow-empty": true,
        ...factory.gFlags(),
      };
      await apiV1.commitAllChanges(factory.props({ args, flags }));

      const params = {
        environment: "development",
        commit_message: "Empty touch",
        allow_empty: true,
        resource_type: "workflow",
        resource_id: "my-workflow",
      };
      sinon.assert.calledWith(stub, "/v1/commits", {}, { params });

      stub.restore();
    });
  });

  describe("promoteAllChanges", () => {
    it("makes a PUT request to /v1/commits/promote with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: { result: "success" },
        }),
      );

      const args = {};
      const flags = {
        to: "staging",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.promoteAllChanges(factory.props({ args, flags }));

      const params = {
        to_environment: "staging",
      };
      sinon.assert.calledWith(stub, "/v1/commits/promote", {}, { params });

      stub.restore();
    });
  });

  describe("promoteOneChange", () => {
    it("makes a PUT request to /v1/commits/:id/promote with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: { commit: factory.commit() },
        }),
      );

      const args = {};
      const flags = {
        only: "example-id",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.promoteOneChange(factory.props({ args, flags }));

      sinon.assert.calledWith(stub, `/v1/commits/${flags.only}/promote`);

      stub.restore();
    });
  });

  describe("listTranslations", () => {
    const flags = {
      environment: "staging",
      annotate: true,
      "hide-uncommitted-changes": true,
      after: "foo",
      before: "bar",
      limit: 99,
      ...factory.gFlags(),
    };
    const resp = {
      status: 200,
      data: {
        entries: [],
        page_info: factory.pageInfo(),
      },
    };

    it("makes a GET request to /v1/translations, without filters", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const stub = sinon
        .stub(apiV1.client, "get")
        .returns(Promise.resolve(resp));

      await apiV1.listTranslations(factory.props({ flags }));

      const params = {
        environment: "staging",
        hide_uncommitted_changes: true,
        after: "foo",
        before: "bar",
        limit: 99,
      };
      sinon.assert.calledWith(stub, "/v1/translations", { params });

      stub.restore();
    });

    it("makes a GET request to /v1/translations, with filters", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);
      const stub = sinon
        .stub(apiV1.client, "get")
        .returns(Promise.resolve(resp));

      const filters = {
        localeCode: "en",
        namespace: "admin",
      };
      await apiV1.listTranslations(factory.props({ flags }), filters);

      const params = {
        environment: "staging",
        hide_uncommitted_changes: true,
        after: "foo",
        before: "bar",
        limit: 99,
        locale_code: "en",
        namespace: "admin",
      };
      sinon.assert.calledWith(stub, "/v1/translations", { params });

      stub.restore();
    });
  });

  describe("getTranslation", () => {
    it("makes a GET request to /v1/translations/:locale_code with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").returns(
        Promise.resolve({
          data: factory.translation(),
        }),
      );

      const flags = {
        environment: "staging",
        annotate: true,
        "hide-uncommitted-changes": true,
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      const translation = {
        localeCode: "foo",
        namespace: "bar",
      };

      await apiV1.getTranslation(factory.props({ flags }), translation);

      const params = {
        environment: "staging",
        hide_uncommitted_changes: true,
        namespace: "bar",
      };
      sinon.assert.calledWith(stub, "/v1/translations/foo", { params });

      stub.restore();
    });
  });

  describe("upsertTranslation", () => {
    it("makes a PUT request to /v1/translations/:locale with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: factory.translation(),
        }),
      );

      const flags = {
        environment: "development",
        annotate: true,
        commit: true,
        "commit-message": "french translation",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      const translation = {
        locale_code: "fr-FR",
        namespace: "tasks",
        content: '{"hello":"Bonjour"}',
      };
      await apiV1.upsertTranslation(factory.props({ flags }), translation);

      const params = {
        environment: "development",
        commit: true,
        commit_message: "french translation",
        namespace: "tasks",
      };
      sinon.assert.calledWith(
        stub,
        "/v1/translations/fr-FR",
        { translation },
        { params },
      );

      stub.restore();
    });
  });

  describe("validateTranslation", () => {
    it("makes a PUT request to /v1/translations/:locale/validate with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: factory.translation(),
        }),
      );

      const flags = {
        environment: "development",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      const translation = {
        locale_code: "fr-FR",
        namespace: "admin",
        content: '{"hello":"Bonjour"}',
      };
      await apiV1.validateTranslation(factory.props({ flags }), translation);

      const params = {
        environment: "development",
        namespace: "admin",
      };
      sinon.assert.calledWith(
        stub,
        "/v1/translations/fr-FR/validate",
        { translation },
        { params },
      );

      stub.restore();
    });
  });

  describe("listPartials", () => {
    it("makes a GET request to /v1/partials with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").returns(
        Promise.resolve({
          status: 200,
          data: {
            entries: [],
            page_info: factory.pageInfo(),
          },
        }),
      );

      const flags = {
        environment: "staging",
        annotate: true,
        "hide-uncommitted-changes": true,
        after: "foo",
        before: "bar",
        limit: 99,
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.listPartials(factory.props({ flags }));

      const params = {
        environment: "staging",
        annotate: true,
        hide_uncommitted_changes: true,
        after: "foo",
        before: "bar",
        limit: 99,
      };
      sinon.assert.calledWith(stub, "/v1/partials", { params });

      stub.restore();
    });
  });

  describe("getPartial", () => {
    it("makes a GET request to /v1/partials/:partialKey with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "get").returns(
        Promise.resolve({
          data: factory.partial(),
        }),
      );

      const args = { partialKey: "cta" };
      const flags = {
        environment: "staging",
        annotate: true,
        "hide-uncommitted-changes": true,
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      await apiV1.getPartial(factory.props({ args, flags }));

      const params = {
        environment: "staging",
        annotate: true,
        hide_uncommitted_changes: true,
      };
      sinon.assert.calledWith(stub, "/v1/partials/cta", { params });

      stub.restore();
    });
  });

  describe("upsertPartial", () => {
    it("makes a PUT request to /v1/partials/:partialKey with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: factory.partial(),
        }),
      );

      const args = { partialKey: "foo" };
      const flags = {
        environment: "development",
        annotate: true,
        commit: true,
        "commit-message": "wip partial",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      const partial = {
        key: "foo",
        name: "New campaign",
        type: PartialType.Html,
        content: "<h1>Hello</h1>",
      };
      await apiV1.upsertPartial(factory.props({ args, flags }), partial);

      const params = {
        environment: "development",
        annotate: true,
        commit: true,
        commit_message: "wip partial",
      };
      sinon.assert.calledWith(
        stub,
        "/v1/partials/foo",
        { partial },
        { params },
      );

      stub.restore();
    });
  });

  describe("validatePartial", () => {
    it("makes a PUT request to /v1/partials/:partialKey/validate with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          data: factory.partial(),
        }),
      );

      const args = { partialKey: "bar" };
      const flags = {
        environment: "development",
        "rogue-flag": "hey",
        ...factory.gFlags(),
      };
      const partial = {
        key: "bar",
        name: "New campaign",
      };
      await apiV1.validatePartial(factory.props({ args, flags }), partial);

      const params = {
        environment: "development",
      };
      sinon.assert.calledWith(
        stub,
        "/v1/partials/bar/validate",
        { partial },
        { params },
      );

      stub.restore();
    });
  });

  describe("rebaseBranch", () => {
    it("makes a PUT request to /v1/branches/:branchSlug/rebase with supported params", async () => {
      const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

      const stub = sinon.stub(apiV1.client, "put").returns(
        Promise.resolve({
          status: 200,
          data: factory.branch(),
        }),
      );

      await apiV1.rebaseBranch("test-branch", "development");

      sinon.assert.calledWith(
        stub,
        "/v1/branches/test-branch/rebase",
        {},
        { params: { environment: "development" } },
      );

      stub.restore();
    });
  });
});
