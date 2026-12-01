/*
 * Arguments that carry the caller's session to a command it runs itself, such as `pull` running
 * `workflow pull`.
 */
export const sessionFlagArgs = (flags: {
  "service-token"?: string;
  region?: string;
  "api-origin"?: string;
}): string[] => [
  ...(flags["service-token"]
    ? ["--service-token", flags["service-token"]]
    : []),
  ...(flags.region ? ["--region", flags.region] : []),
  ...(flags["api-origin"] ? ["--api-origin", flags["api-origin"]] : []),
];
