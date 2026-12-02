import { isEqual, omit } from "lodash";

import { AnyObj } from "@/lib/helpers/object.isomorphic";

import {
  GuideGroupData,
  GuideGroupDisplayInterval,
  GuideGroupInput,
} from "./types";

export const formatDisplayInterval = (
  interval: GuideGroupDisplayInterval | null | undefined,
): string => {
  if (!interval) return "No wait";

  const unit =
    interval.value === 1 ? interval.unit.replace(/s$/, "") : interval.unit;
  return `${interval.value} ${unit}`;
};

export const formatGuideKeys = (keys: string[]): string =>
  keys.length > 0
    ? keys.map((key, idx) => `${idx + 1}. ${key}`).join("\n")
    : "-";

export const countGuides = (guideGroup: GuideGroupData): number =>
  guideGroup.display_sequence.unthrottled.length +
  guideGroup.display_sequence.throttled.length;

/*
 * Local file content to request payload
 */

const DISPLAY_INTERVAL_UNITS = ["minutes", "hours", "days"];

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === "string");

const validateDisplayInterval = (value: unknown): string | undefined => {
  if (value === undefined || value === null) return undefined;

  const { unit, value: amount } = (value || {}) as AnyObj;
  const valid =
    typeof value === "object" &&
    !Array.isArray(value) &&
    DISPLAY_INTERVAL_UNITS.includes(unit as string) &&
    Number.isInteger(amount) &&
    (amount as number) >= 1;

  return valid
    ? undefined
    : `"display_interval" must be null or an object with a "unit" of ${DISPLAY_INTERVAL_UNITS.join(
        ", ",
      )} and a whole-number "value" of 1 or more`;
};

const validatePreviewUrl = (value: unknown): string | undefined =>
  value === undefined || value === null || typeof value === "string"
    ? undefined
    : `"preview_url" must be a string or null`;

const validateDisplaySequence = (value: unknown): string | undefined => {
  if (value === undefined) return undefined;

  const { unthrottled, throttled } = (value || {}) as AnyObj;
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    !isStringArray(unthrottled) ||
    !isStringArray(throttled)
  ) {
    return `"display_sequence" must be an object with "unthrottled" and "throttled" lists of guide keys`;
  }

  const keys = [...unthrottled, ...throttled];
  const duplicates = [
    ...new Set(keys.filter((key, idx) => keys.indexOf(key) !== idx)),
  ];

  return duplicates.length > 0
    ? `"display_sequence" lists guides more than once: ${duplicates.join(", ")}`
    : undefined;
};

/*
 * Checks the shape of one guide group entry in groups.json, so a
 * malformed file fails before anything is sent. The API still checks that each
 * guide key names a guide in the target environment.
 */
export const validateGuideGroupContent = (content: AnyObj): string[] => {
  const { display_interval, preview_url, display_sequence } = content;

  if (
    display_interval === undefined &&
    preview_url === undefined &&
    display_sequence === undefined
  ) {
    return [
      `Nothing to push: set at least one of "display_interval", "preview_url" or "display_sequence"`,
    ];
  }

  return [
    validateDisplayInterval(display_interval),
    validatePreviewUrl(preview_url),
    validateDisplaySequence(display_sequence),
  ].filter((error): error is string => error !== undefined);
};

/*
 * Builds the update payload from local file content. Only the writable fields
 * present in the file are sent, so a field left out stays as it is in Knock.
 */
export const toGuideGroupInput = (content: AnyObj): GuideGroupInput => {
  const input: GuideGroupInput = {};

  if ("display_interval" in content) {
    input.display_interval =
      content.display_interval as GuideGroupInput["display_interval"];
  }

  if ("preview_url" in content) {
    input.preview_url = content.preview_url as GuideGroupInput["preview_url"];
  }

  if ("display_sequence" in content) {
    input.display_sequence =
      content.display_sequence as GuideGroupInput["display_sequence"];
  }

  return input;
};

/*
 * Drops display sequence keys that don't name a guide in the remote group.
 * The remote sequence lists every guide in the environment that isn't
 * archived, so a dropped key is a guide that was archived, or that hasn't
 * reached this environment yet (for example, not yet promoted). Pushing it
 * would fail the whole update.
 */
export const reconcileWithRemote = (
  input: GuideGroupInput,
  remote: GuideGroupData,
): { input: GuideGroupInput; skippedKeys: string[] } => {
  if (!input.display_sequence) return { input, skippedKeys: [] };

  const remoteKeys = new Set([
    ...remote.display_sequence.unthrottled,
    ...remote.display_sequence.throttled,
  ]);

  const { unthrottled, throttled } = input.display_sequence;
  const skippedKeys = [...unthrottled, ...throttled].filter(
    (key) => !remoteKeys.has(key),
  );

  if (skippedKeys.length === 0) return { input, skippedKeys };

  const sequence = {
    unthrottled: unthrottled.filter((key) => remoteKeys.has(key)),
    throttled: throttled.filter((key) => remoteKeys.has(key)),
  };

  // With no keys left, an empty sequence would move every remote guide to the
  // back as throttled. Leave the remote order as it is instead.
  if (sequence.unthrottled.length === 0 && sequence.throttled.length === 0) {
    return { input: omit(input, ["display_sequence"]), skippedKeys };
  }

  return { input: { ...input, display_sequence: sequence }, skippedKeys };
};

/*
 * Keeps only the given guide keys in a guide group's display sequence. Used on
 * pull, so groups.json doesn't name guides that weren't pulled.
 */
export const withOnlyGuideKeys = (
  guideGroup: GuideGroupData,
  guideKeys: string[],
): GuideGroupData => {
  const keys = new Set(guideKeys);
  const { unthrottled, throttled } = guideGroup.display_sequence;

  return {
    ...guideGroup,
    display_sequence: {
      unthrottled: unthrottled.filter((key) => keys.has(key)),
      throttled: throttled.filter((key) => keys.has(key)),
    },
  };
};

/*
 * Whether sending the given payload would leave the remote group as it is.
 */
export const isUnchangedFromRemote = (
  input: GuideGroupInput,
  remote: GuideGroupData,
): boolean =>
  (["display_interval", "preview_url", "display_sequence"] as const).every(
    (field) => !(field in input) || isEqual(input[field], remote[field]),
  );
