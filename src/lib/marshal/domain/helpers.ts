import { DomainData } from "./types";

export const formatActiveIn = (domain: DomainData): string =>
  domain.environments.length > 0 ? domain.environments.join(", ") : "-";

export const ACTIVE_IN_NONE = "none";

// Turns repeated --active-in flags into environment slugs. `none` alone clears them all.
export const parseActiveIn = (
  values: string[] | undefined,
): { environments?: string[]; error?: string } => {
  if (!values || values.length === 0) return {};

  const slugs = [...new Set(values.map((value) => value.trim()))];

  if (slugs.includes(ACTIVE_IN_NONE)) {
    return slugs.length === 1
      ? { environments: [] }
      : { error: "--active-in none can't be combined with environments." };
  }

  if (slugs.includes("")) {
    return { error: "--active-in takes an environment slug." };
  }

  return { environments: slugs };
};

// Wrapped in an object so tests can skip the wait.
export const pollTimer = {
  async sleep(ms: number): Promise<void> {
    await new Promise((resolve) => {
      setTimeout(resolve, ms);
    });
  },
};
