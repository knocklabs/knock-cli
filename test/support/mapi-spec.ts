/*
 * A small slice of control's /v1/openapi document, in the shape
 * OpenApiSpex renders it, for `knock mapi` tests.
 */
const envParam = { name: "environment", in: "query", required: true };
const branchParam = { name: "branch", in: "query", required: false };
const pageParams = [
  { name: "after", in: "query", required: false },
  { name: "before", in: "query", required: false },
  { name: "limit", in: "query", required: false },
];
const body = {
  content: { "application/json": { schema: { type: "object" } } },
};

export const mapiSpec = {
  openapi: "3.0.0",
  info: { title: "Knock Management API (mAPI)", version: "1.0" },
  paths: {
    "/v1/openapi": {
      get: { operationId: "renderSpec", summary: "OpenAPI spec" },
    },
    "/v1/tags": {
      get: { operationId: "listTags", summary: "List tags", tags: ["Tags"] },
    },
    "/v1/tags/{name}": {
      parameters: [{ name: "name", in: "path", required: true }],
      put: {
        operationId: "upsertTag",
        summary: "Upsert a tag",
        tags: ["Tags"],
        requestBody: body,
      },
      delete: {
        operationId: "deleteTag",
        summary: "Delete a tag",
        tags: ["Tags"],
      },
    },
    "/v1/sources/{key}/logs": {
      get: {
        operationId: "listSourceLogs",
        summary: "List source logs",
        description: "Returns event logs received by a source.",
        tags: ["Sources"],
        parameters: [
          { name: "key", in: "path", required: true },
          { ...envParam, required: true },
          { name: "event", in: "query", description: "Filter by event." },
          ...pageParams,
        ],
      },
    },
    "/v1/templates/preview": {
      post: {
        operationId: "previewTemplate",
        summary: "Preview a template",
        tags: ["Templates"],
        parameters: [envParam, branchParam],
        requestBody: body,
      },
    },
    "/v1/commits/promote": {
      put: {
        operationId: "promoteAllCommits",
        summary: "Promote all changes",
        tags: ["Commits"],
        parameters: [{ name: "to_environment", in: "query", required: true }],
      },
    },
    "/v1/commits/{id}": {
      get: {
        operationId: "getCommit",
        summary: "Get a commit",
        tags: ["Commits"],
        parameters: [{ name: "id", in: "path", required: true }],
      },
    },
    "/v1/commits/{id}/promote": {
      put: {
        operationId: "promoteOneCommit",
        summary: "Promote one commit",
        tags: ["Commits"],
        parameters: [{ name: "id", in: "path", required: true }],
      },
    },
    "/v1/commits": {
      put: {
        operationId: "commitAllChanges",
        summary: "Commit all changes",
        tags: ["Commits"],
        parameters: [envParam, branchParam],
      },
    },
    "/v1/workflows/{key}": {
      put: {
        operationId: "upsertWorkflow",
        summary: "Upsert a workflow",
        tags: ["Workflows"],
        parameters: [
          { name: "key", in: "path", required: true },
          envParam,
          branchParam,
        ],
        requestBody: body,
      },
    },
    "/v1/workflows/{key}/run": {
      put: {
        operationId: "runWorkflow",
        summary: "Run a workflow",
        tags: ["Workflows"],
        parameters: [
          { name: "key", in: "path", required: true },
          envParam,
          branchParam,
        ],
        requestBody: body,
      },
    },
    "/v1/preference_center/reset": {
      put: {
        operationId: "resetPreferenceCenter",
        summary: "Reset the preference center",
        tags: ["Preference center"],
        parameters: [envParam],
      },
    },
    "/private/tasks/run": {
      post: { operationId: "runTask", summary: "Not part of /v1" },
    },
  },
};
