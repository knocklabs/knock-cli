import * as path from "node:path";

import * as fs from "fs-extra";

import { sandboxDir } from "@/lib/helpers/const";
import * as Audience from "@/lib/marshal/audience";
import * as EmailLayout from "@/lib/marshal/email-layout";
import * as Goal from "@/lib/marshal/goal";
import * as Guide from "@/lib/marshal/guide";
import * as MessageType from "@/lib/marshal/message-type";
import * as Partial from "@/lib/marshal/partial";
import * as ReusableRequest from "@/lib/marshal/reusable-request";
import * as Workflow from "@/lib/marshal/workflow";

import { expect } from "../../support/oclif-test";

// The include and exclude lists in knock.json reach each resource type the
// same way: the index dir target carries a keyFilter for `--all` reads, and
// the index dir writer takes preserveLocal for `--all` pulls.
const RESOURCES = [
  {
    name: "audience",
    json: Audience.AUDIENCE_JSON,
    targetType: "audiencesIndexDir",
    read: Audience.readAllForCommandTarget,
    write: Audience.writeAudiencesIndexDir,
  },
  {
    name: "partial",
    json: Partial.PARTIAL_JSON,
    targetType: "partialsIndexDir",
    read: Partial.readAllForCommandTarget,
    write: Partial.writePartialsIndexDir,
  },
  {
    name: "email layout",
    json: EmailLayout.LAYOUT_JSON,
    targetType: "emailLayoutsIndexDir",
    read: EmailLayout.readAllForCommandTarget,
    write: EmailLayout.writeEmailLayoutIndexDir,
  },
  {
    name: "reusable request",
    json: ReusableRequest.REUSABLE_REQUEST_JSON,
    targetType: "reusableRequestsIndexDir",
    read: ReusableRequest.readAllForCommandTarget,
    write: ReusableRequest.writeReusableRequestsIndexDir,
  },
  {
    name: "goal",
    json: Goal.GOAL_JSON,
    targetType: "goalsIndexDir",
    read: Goal.readAllForCommandTarget,
    write: Goal.writeGoalsIndexDir,
  },
  {
    name: "workflow",
    json: Workflow.WORKFLOW_JSON,
    targetType: "workflowsIndexDir",
    read: Workflow.readAllForCommandTarget,
    write: Workflow.writeWorkflowsIndexDir,
  },
  {
    name: "message type",
    json: MessageType.MESSAGE_TYPE_JSON,
    targetType: "messageTypesIndexDir",
    read: MessageType.readAllForCommandTarget,
    write: MessageType.writeMessageTypesIndexDir,
  },
  {
    name: "guide",
    json: Guide.GUIDE_JSON,
    targetType: "guidesIndexDir",
    read: Guide.readAllForCommandTarget,
    write: Guide.writeGuidesIndexDir,
  },
] as const;

describe("lib/marshal key filters", () => {
  const indexDirPath = path.resolve(sandboxDir, "index");

  beforeEach(() => {
    fs.removeSync(sandboxDir);
    for (const key of ["keep", "drop"]) {
      for (const { json } of RESOURCES) {
        fs.outputJsonSync(path.resolve(indexDirPath, json, key, json), {
          name: key,
        });
      }
    }
  });

  after(() => {
    fs.removeSync(sandboxDir);
  });

  for (const { name, json, targetType, read } of RESOURCES) {
    it(`reads only kept ${name} dirs from an index dir`, async () => {
      const target = {
        type: targetType,
        context: { abspath: path.resolve(indexDirPath, json), exists: true },
        keyFilter: (key: string) => key !== "drop",
      };

      const [entries, errors] = await (read as any)(target);

      expect(errors).to.eql([]);
      expect(entries.map((entry: { key: string }) => entry.key)).to.eql([
        "keep",
      ]);
    });
  }

  for (const { name, json, write } of RESOURCES) {
    it(`preserves filtered local ${name} dirs on an index dir write`, async () => {
      const abspath = path.resolve(indexDirPath, json);

      await (write as any)({ abspath, exists: true }, [], {
        preserveLocal: (dirName: string) => dirName === "drop",
      });

      expect(fs.readdirSync(abspath)).to.eql(["drop"]);
    });
  }
});
