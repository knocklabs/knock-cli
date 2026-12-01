/*
 * Knock runs in several sites (regions), each with its own control plane and dashboard.
 * OAuth for every site goes through one AuthKit environment (signin.knock.app), so the
 * access token says which site owns the account the user picked.
 */
import { DEFAULT_API_URL, DEFAULT_DASHBOARD_URL } from "./urls";

export type KnockSite = {
  apiOrigin: string;
  dashboardOrigin: string;
};

export const KNOCK_SITES = {
  us1: {
    apiOrigin: DEFAULT_API_URL,
    dashboardOrigin: DEFAULT_DASHBOARD_URL,
  },
  eu1: {
    apiOrigin: "https://control.eu.knock.app",
    dashboardOrigin: "https://dashboard.eu.knock.app",
  },
} satisfies Record<string, KnockSite>;

export type KnockSiteId = keyof typeof KNOCK_SITES;

// What people type for `--region` and `KNOCK_REGION`.
export const REGION_SITES = {
  us: "us1",
  eu: "eu1",
} as const satisfies Record<string, KnockSiteId>;

export type KnockRegion = keyof typeof REGION_SITES;

export const KNOCK_REGIONS = Object.keys(REGION_SITES) as KnockRegion[];

const isKnockRegion = (value: string): value is KnockRegion =>
  Object.hasOwn(REGION_SITES, value);

/*
 * Reads a `--region` or `KNOCK_REGION` value. Case doesn't matter, and a site id such as
 * `eu1` works too.
 */
export function parseRegion(input: string): KnockRegion {
  const value = input.trim().toLowerCase();
  if (isKnockRegion(value)) return value;

  const region = KNOCK_REGIONS.find((key) => REGION_SITES[key] === value);
  if (region) return region;

  throw new Error(
    `Unknown region "${input}". Expected one of: ${KNOCK_REGIONS.join(", ")}.`,
  );
}

export const siteForRegion = (region: KnockRegion): KnockSite =>
  KNOCK_SITES[REGION_SITES[region]];

const DEFAULT_SITE_ID: KnockSiteId = "us1";

const ACCOUNT_CLAIM = "urn:knock:account";

export const isKnockSiteId = (value: string): value is KnockSiteId =>
  Object.hasOwn(KNOCK_SITES, value);

function decodeJwtPayload(token: string): Record<string, unknown> | undefined {
  const [, payload] = token.split(".");
  if (!payload) return undefined;

  try {
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    );
    return decoded && typeof decoded === "object" ? decoded : undefined;
  } catch {
    return undefined;
  }
}

/*
 * Reads the site from the token's account claim. The claim is a bare account id on us1 and
 * `<site>:<account id>` elsewhere. Returns undefined for a token that is not a JWT, or names a
 * site this CLI does not know, so the caller can keep its current origins.
 */
export function siteFromAccessToken(token: string): KnockSiteId | undefined {
  const claim = decodeJwtPayload(token)?.[ACCOUNT_CLAIM];
  if (typeof claim !== "string" || claim === "") return undefined;

  const separator = claim.indexOf(":");
  if (separator === -1) return DEFAULT_SITE_ID;

  const siteId = claim.slice(0, separator);
  return isKnockSiteId(siteId) ? siteId : undefined;
}
