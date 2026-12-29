import { ux } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { CustomArgs } from "@/lib/helpers/arg";
import { formatDateTime } from "@/lib/helpers/date";
import { withSpinner } from "@/lib/helpers/request";
import { DomainData, formatActiveIn } from "@/lib/marshal/domain";

export default class DomainGet extends BaseCommand<typeof DomainGet> {
  static summary = "Display a custom domain and the DNS records it needs.";

  static description =
    "Publish the DNS records with your DNS provider so Knock can verify the domain. Active-in environments are the ones in your current project.";

  static args = {
    hostname: CustomArgs.nonEmptyString({
      required: true,
      description: "The domain's hostname, such as preferences.example.com.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<DomainData | void> {
    const resp = await withSpinner<DomainData>(() =>
      this.apiV1.getDomain(this.props),
    );

    if (this.jsonEnabled()) return resp.data;

    this.render(resp.data);
  }

  render(domain: DomainData): void {
    this.log(`‣ Showing domain \`${domain.domain}\`\n`);

    if (domain.status === "failed" && domain.status_reason) {
      this.log(`Verification failed: ${domain.status_reason}\n`);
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

    ux.table(
      rows,
      {
        key: { header: "Domain", minWidth: 16 },
        value: { header: "", minWidth: 24 },
      },
      { "no-truncate": true },
    );

    this.log("\n‣ DNS records\n");

    if (domain.dns_records.length === 0) {
      this.log("No DNS records.");
      return;
    }

    // Never cut off a record: people copy them into their DNS provider.
    ux.table(
      domain.dns_records,
      {
        type: { header: "Type" },
        name: { header: "Name" },
        value: { header: "Value" },
      },
      { "no-truncate": true },
    );
  }
}
