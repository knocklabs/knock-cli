import { GuideGroupData, GuideGroupDisplayInterval } from "./types";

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
