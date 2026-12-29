import { DomainData, LinkType } from "./types";

export const formatActiveIn = (domain: DomainData): string =>
  domain.environments.length > 0 ? domain.environments.join(", ") : "-";

// Clears a repeatable flag's current values.
export const NONE = "none";

// Turns repeated --active-in flags into environment slugs. `none` alone clears them all.
export const parseActiveIn = (
  values: string[] | undefined,
): { environments?: string[]; error?: string } => {
  if (!values || values.length === 0) return {};

  const slugs = [...new Set(values.map((value) => value.trim()))];

  if (slugs.includes(NONE)) {
    return slugs.length === 1
      ? { environments: [] }
      : { error: "--active-in none can't be combined with environments." };
  }

  if (slugs.includes("")) {
    return { error: "--active-in takes an environment slug." };
  }

  return { environments: slugs };
};

// Turns repeated --link-type flags, already checked by oclif, into link types. `none` alone clears
// them all.
export const parseLinkTypes = (
  values: string[] | undefined,
): { linkTypes?: LinkType[]; error?: string } => {
  if (!values || values.length === 0) return {};

  const types = [...new Set(values)];

  if (types.includes(NONE)) {
    return types.length === 1
      ? { linkTypes: [] }
      : { error: "--link-type none can't be combined with link types." };
  }

  return { linkTypes: types as LinkType[] };
};

// Wrapped in an object so tests can skip the wait.
export const pollTimer = {
  now(): number {
    return performance.now();
  },

  async sleep(ms: number): Promise<void> {
    await new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  },
};
