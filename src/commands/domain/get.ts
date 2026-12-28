import { Args } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { withSpinner } from "@/lib/helpers/request";
import { DomainData, renderDomain } from "@/lib/marshal/domain";

export default class DomainGet extends BaseCommand<typeof DomainGet> {
  static summary = "Display a custom domain and the DNS records it needs.";

  static description =
    "Publish the DNS records with your DNS provider so Knock can verify the domain. Active-in environments are the ones in your current project.";

  static args = {
    hostname: Args.string({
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

    this.log(`‣ Showing domain \`${resp.data.domain}\`\n`);
    renderDomain((message) => this.log(message), resp.data);
  }
}
