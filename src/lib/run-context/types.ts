import { DirContext } from "@/lib/helpers/fs";

/*
 * Core run context object, based on the location of the command invoked.
 */

export type RunContext = {
  cwd: string;
  commandId: string | undefined;
  resourceDir?: ResourceDirContext;
};

export type T = RunContext;

/*
 * Resource directory context
 */

export type ResourceType =
  | "audience"
  | "workflow"
  | "email_layout"
  | "translation"
  | "partial"
  | "message_type"
  | "guide"
  | "guide_group"
  | "goal"
  | "reusable_request"
  | "reusable_step"
  | "warehouse_sync"
  | "broadcast";

type ResourceDirContextBase = DirContext & {
  type: ResourceType;
  key: string;
};

export type AudienceDirContext = ResourceDirContextBase & {
  type: "audience";
};

export type WorkflowDirContext = ResourceDirContextBase & {
  type: "workflow";
};

export type EmailLayoutDirContext = ResourceDirContextBase & {
  type: "email_layout";
};

export type TranslationDirContext = ResourceDirContextBase & {
  type: "translation";
};

export type PartialDirContext = ResourceDirContextBase & {
  type: "partial";
};

export type MessageTypeDirContext = ResourceDirContextBase & {
  type: "message_type";
};

export type GuideDirContext = ResourceDirContextBase & {
  type: "guide";
};

export type GuideGroupDirContext = ResourceDirContextBase & {
  type: "guide_group";
};

export type GoalDirContext = ResourceDirContextBase & {
  type: "goal";
};

export type ReusableRequestDirContext = ResourceDirContextBase & {
  type: "reusable_request";
};

export type ReusableStepDirContext = ResourceDirContextBase & {
  type: "reusable_step";
};

export type WarehouseSyncDirContext = ResourceDirContextBase & {
  type: "warehouse_sync";
};

export type BroadcastDirContext = ResourceDirContextBase & {
  type: "broadcast";
};

export type ResourceDirContext =
  | AudienceDirContext
  | WorkflowDirContext
  | EmailLayoutDirContext
  | TranslationDirContext
  | PartialDirContext
  | MessageTypeDirContext
  | GuideDirContext
  | GuideGroupDirContext
  | GoalDirContext
  | ReusableRequestDirContext
  | ReusableStepDirContext
  | WarehouseSyncDirContext
  | BroadcastDirContext;

export type ResourceTarget = {
  commandId: string;
  type: ResourceType;
  key?: string;
};
