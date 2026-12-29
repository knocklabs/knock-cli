import { DomainData } from "@/lib/marshal/domain";

export const trackingDomain: DomainData = {
  domain: "links.example.com",
  type: "tracking_link",
  status: "verified",
  status_reason: null,
  environments: ["development", "production"],
  link_types: ["longlink", "tracking_pixel"],
  dns_records: [
    {
      type: "CNAME",
      name: "links.example.com",
      value: "a-very-long-cname-target-that-should-never-be-cut-off.knock.app",
    },
  ],
  created_at: "2026-12-28T00:00:00Z",
  updated_at: "2026-12-28T00:00:00Z",
};

export const failedPreferenceDomain: DomainData = {
  domain: "preferences.example.com",
  type: "preference_center",
  status: "failed",
  status_reason: "The CNAME record wasn't found.",
  environments: [],
  link_types: null,
  dns_records: [
    {
      type: "CNAME",
      name: "preferences.example.com",
      value: "cname.knock.app",
    },
  ],
  created_at: "2026-12-28T00:00:00Z",
  updated_at: "2026-12-28T00:00:00Z",
};
