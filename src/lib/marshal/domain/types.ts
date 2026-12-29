export const DOMAIN_TYPES = ["preference_center", "tracking_link"] as const;

export type DomainType = (typeof DOMAIN_TYPES)[number];

export const DOMAIN_STATUSES = [
  "not_started",
  "pending",
  "verified",
  "failed",
] as const;

export type DomainStatus = (typeof DOMAIN_STATUSES)[number];

export const LINK_TYPES = ["longlink", "shortlink", "tracking_pixel"] as const;

export type LinkType = (typeof LINK_TYPES)[number];

export type DnsRecord = {
  type: string;
  name: string;
  value: string;
};

export type DomainData = {
  domain: string;
  type: DomainType;
  status: DomainStatus;
  status_reason: string | null;
  // Slugs of the environments in the request's project that the domain is active in.
  environments: string[];
  // Only set for tracking link domains.
  link_types: LinkType[] | null;
  dns_records: DnsRecord[];
  created_at: string;
  updated_at: string;
};

// The body of an upsert. A field left out keeps its current value.
export type DomainInput = {
  type?: DomainType;
  environments?: string[];
  link_types?: LinkType[];
};
