import { formatDateTime } from "@/lib/helpers/date";
import { table } from "@/lib/helpers/table";

import { formatActiveIn } from "./helpers";
import { DomainData } from "./types";

type Log = (message: string) => void;

// Prints a domain and the DNS records to publish for it, as `domain get` shows them.
export const renderDomain = (log: Log, domain: DomainData): void => {
  if (domain.status === "failed" && domain.status_reason) {
    log(`Verification failed: ${domain.status_reason}\n`);
  }

  const rows = [
    { key: "Domain", value: domain.domain },
    { key: "Type", value: domain.type },
    { key: "Status", value: domain.status },
    { key: "Active in", value: formatActiveIn(domain) },
    ...(domain.link_types
      ? [{ key: "Link types", value: domain.link_types.join(", ") || "-" }]
      : []),
    { key: "Created at", value: formatDateTime(domain.created_at) },
    { key: "Updated at", value: formatDateTime(domain.updated_at) },
  ];

  table(
    rows,
    {
      key: { header: "Domain", minWidth: 16 },
      value: { header: "", minWidth: 24 },
    },
    { "no-truncate": true },
  );

  log("\n‣ DNS records\n");

  if (domain.dns_records.length === 0) {
    log("No DNS records.");
    return;
  }

  // Never cut off a record: people copy them into their DNS provider.
  table(
    domain.dns_records,
    {
      type: { header: "Type" },
      name: { header: "Name" },
      value: { header: "Value" },
    },
    { "no-truncate": true },
  );
};
