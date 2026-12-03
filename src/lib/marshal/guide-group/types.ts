/**
 * How long to wait after one throttled guide is shown before showing the next.
 */
export type GuideGroupDisplayInterval = {
  unit: "minutes" | "hours" | "days";
  value: number;
};

/**
 * The order guides are shown in, as guide keys. Unthrottled guides skip the
 * display interval and come first.
 */
export type GuideGroupDisplaySequence = {
  unthrottled: string[];
  throttled: string[];
};

/**
 * Guide group data from the Management API. Each environment has one group,
 * with the key `default`, that holds every guide in the environment.
 */
export type GuideGroupData = {
  key: string;
  name: string;
  display_interval: GuideGroupDisplayInterval | null;
  preview_url: string | null;
  display_sequence: GuideGroupDisplaySequence;
  created_at: string;
  updated_at: string;
};

/**
 * Writable guide group payload. Every field is optional, and a field left out
 * stays as it is. Null clears the display interval or the preview URL.
 */
export type GuideGroupInput = {
  display_interval?: GuideGroupDisplayInterval | null;
  preview_url?: string | null;
  display_sequence?: GuideGroupDisplaySequence;
};
