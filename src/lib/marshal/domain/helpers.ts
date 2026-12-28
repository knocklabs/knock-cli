import { DomainData } from "./types";

export const formatActiveIn = (domain: DomainData): string =>
  domain.environments.length > 0 ? domain.environments.join(", ") : "-";
