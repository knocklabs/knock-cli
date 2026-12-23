import { Flags } from "@oclif/core";

const GOAL_RESOURCE_TYPES = ["workflow", "guide", "broadcast"] as const;

type GoalResourceType = (typeof GOAL_RESOURCE_TYPES)[number];

type GoalResource = {
  resourceType: GoalResourceType;
  resourceKey: string;
};

export const goalResourceFlags = {
  workflow: Flags.string({
    summary: "The key of the workflow.",
    exactlyOne: [...GOAL_RESOURCE_TYPES],
  }),
  guide: Flags.string({
    summary: "The key of the guide.",
    exactlyOne: [...GOAL_RESOURCE_TYPES],
  }),
  broadcast: Flags.string({
    summary: "The key of the broadcast.",
    exactlyOne: [...GOAL_RESOURCE_TYPES],
  }),
};

// oclif's exactlyOne guarantees one of the flags is set.
export const goalResourceFromFlags = (
  flags: Partial<Record<GoalResourceType, string>>,
): GoalResource => {
  for (const resourceType of GOAL_RESOURCE_TYPES) {
    const resourceKey = flags[resourceType];
    if (resourceKey) return { resourceType, resourceKey };
  }

  throw new Error("Pass one of --workflow, --guide, or --broadcast.");
};
