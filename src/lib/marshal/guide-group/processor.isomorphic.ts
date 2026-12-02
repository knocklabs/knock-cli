import { AnyObj } from "@/lib/helpers/object.isomorphic";

import { GuideGroupData } from "./types";

export const GUIDE_GROUP_JSON = "guide_group.json";

export type GuideGroupDirBundle = {
  [relpath: string]: AnyObj;
};

/*
 * Builds the local guide_group.json content from a remote guide group. The
 * writable fields stay at the top level, the name goes under `__readonly`, and
 * the timestamps are left out to avoid noisy diffs.
 */
export const buildGuideGroupDirBundle = (
  remoteGuideGroup: GuideGroupData,
): GuideGroupDirBundle => {
  const { key, name, display_interval, preview_url, display_sequence } =
    remoteGuideGroup;

  return {
    [GUIDE_GROUP_JSON]: {
      key,
      display_interval,
      preview_url,
      display_sequence,
      __readonly: { name },
    },
  };
};
