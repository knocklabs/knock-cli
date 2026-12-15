import { z } from "zod";

import type { BulkResourceType } from "../resources";

/**
 * Bulk resource types that can be filtered by key in knock.json. Translations
 * are left out because they are identified by locale, not by key, and tags and
 * preference categories because each is kept as one catalog file.
 */
export type FilterableResourceType = Exclude<
  BulkResourceType,
  "translation" | "tag" | "preference_category"
>;

/**
 * The knock.json property for each filterable resource type. These match the
 * resource subdirectory names in the knock directory.
 */
export const RESOURCE_FILTER_CONFIG_KEYS = {
  audience: "audiences",
  partial: "partials",
  email_layout: "layouts",
  reusable_request: "reusable-requests",
  goal: "goals",
  workflow: "workflows",
  message_type: "message-types",
  guide: "guides",
} as const satisfies Record<FilterableResourceType, string>;

export const isFilterableResourceType = (
  resourceType: BulkResourceType,
): resourceType is FilterableResourceType =>
  Object.hasOwn(RESOURCE_FILTER_CONFIG_KEYS, resourceType);

export const resourceKeyFilterConfigSchema = z
  .object({
    include: z.array(z.string()).optional(),
    exclude: z.array(z.string()).optional(),
  })
  .strict();

export type ResourceKeyFilterConfig = z.infer<
  typeof resourceKeyFilterConfigSchema
>;

/*
 * Returns a predicate for one include or exclude pattern. A `*` matches any
 * run of characters, so `onboarding-*` matches `onboarding-step-1`. Matching
 * is case insensitive, as resource keys are lowercase.
 */
const buildPatternMatcher = (pattern: string): ((key: string) => boolean) => {
  const source = pattern
    .split("*")
    .map((part) => part.replace(/[$()+.?[\\\]^{|}]/g, "\\$&"))
    .join(".*");

  const regex = new RegExp(`^${source}$`, "i");
  return (key) => regex.test(key);
};

/*
 * Builds the key predicate used by `--all` pulls and pushes, and by the bulk
 * `knock pull` and `knock push`:
 *
 * - `include` is an allowlist: when set, only matching keys are kept.
 * - `exclude` drops matching keys, and wins over `include`.
 *
 * With no filter configured, every key is kept.
 */
export const buildResourceKeyFilter = (
  filterConfig?: ResourceKeyFilterConfig,
): ((key: string) => boolean) => {
  const { include, exclude } = filterConfig || {};

  const includeMatchers = include?.map((pattern) =>
    buildPatternMatcher(pattern),
  );
  const excludeMatchers = (exclude || []).map((pattern) =>
    buildPatternMatcher(pattern),
  );

  return (key) => {
    if (includeMatchers && !includeMatchers.some((match) => match(key))) {
      return false;
    }

    return !excludeMatchers.some((match) => match(key));
  };
};
