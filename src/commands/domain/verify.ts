import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { CustomArgs } from "@/lib/helpers/arg";
import { ApiError } from "@/lib/helpers/error";
import { isSuccessResp } from "@/lib/helpers/request";
import { spinner } from "@/lib/helpers/ux";
import {
  DomainData,
  formatDomainErrorMessage,
  pollTimer,
  renderDomain,
} from "@/lib/marshal/domain";

export const POLL_INTERVAL_SECONDS = 10;
const DEFAULT_TIMEOUT_SECONDS = 600;
const MAX_TIMEOUT_SECONDS = 3600;
// How many checks in a row can go wrong before --wait gives up.
export const MAX_POLL_FAILURES = 5;

export default class DomainVerify extends BaseCommand<typeof DomainVerify> {
  static summary = "Check a custom domain's DNS records.";

  static description =
    "Starts the check and returns while Knock checks the records. Pass --wait to wait until the domain is verified or fails; the command then exits with an error if it fails or times out. DNS changes can take a while to spread, so check again later if the records were published recently.";

  static flags = {
    wait: Flags.boolean({
      summary: "Wait until the domain is verified or fails.",
    }),
    timeout: Flags.integer({
      summary: "Seconds to wait with --wait.",
      default: DEFAULT_TIMEOUT_SECONDS,
      min: POLL_INTERVAL_SECONDS,
      max: MAX_TIMEOUT_SECONDS,
    }),
  };

  static args = {
    hostname: CustomArgs.nonEmptyString({
      required: true,
      description: "The domain's hostname, such as links.example.com.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<DomainData | void> {
    const { args, flags } = this.props;

    spinner.start("‣ Verifying");
    const resp = await this.apiV1.verifyDomain(args.hostname);

    if (!isSuccessResp(resp)) {
      this.error(new ApiError(formatDomainErrorMessage(resp, "manage")));
    }

    let { domain } = resp.data;
    if (flags.wait) domain = await this.waitForResult(domain, flags.timeout);

    if (flags.wait && domain.status === "failed") {
      const reason = domain.status_reason ? ` ${domain.status_reason}` : "";
      this.notVerified(
        domain,
        `Verifying \`${domain.domain}\` failed.${reason} Check the DNS records, then run this again.`,
      );
    }

    if (flags.wait && domain.status !== "verified") {
      this.notVerified(
        domain,
        `Domain \`${domain.domain}\` is still ${domain.status} after ${flags.timeout}s. DNS changes can take a while to spread, so check again later.`,
      );
    }

    spinner.stop();

    if (this.jsonEnabled()) return domain;

    this.log(`‣ ${this.summarize(domain)}\n`);
    renderDomain((message) => this.log(message), domain);
  }

  async waitForResult(
    domain: DomainData,
    timeoutSeconds: number,
  ): Promise<DomainData> {
    const polls = Math.floor(timeoutSeconds / POLL_INTERVAL_SECONDS);
    let current = domain;
    let failures = 0;

    for (let poll = 0; poll < polls && isChecking(current); poll++) {
      // eslint-disable-next-line no-await-in-loop
      await pollTimer.sleep(POLL_INTERVAL_SECONDS * 1000);

      try {
        // eslint-disable-next-line no-await-in-loop
        current = await this.fetchDomain(current.domain);
        failures = 0;
      } catch (error) {
        failures += 1;

        // A long wait can outlive the access token it started with.
        const canRetry = isAuthError(error)
          ? // eslint-disable-next-line no-await-in-loop
            await this.refreshApiClient()
          : isRetryableError(error);

        if (!canRetry || failures >= MAX_POLL_FAILURES) {
          this.error(error as Error);
        }
      }
    }

    return current;
  }

  private async fetchDomain(hostname: string): Promise<DomainData> {
    const resp = await this.apiV1.getDomain({
      ...this.props,
      args: { hostname },
    });

    if (!isSuccessResp(resp)) {
      throw new ApiError(formatDomainErrorMessage(resp, "read"), resp.status);
    }

    return resp.data;
  }

  private notVerified(domain: DomainData, reason: string): never {
    const records = `These DNS records must be published:\n${formatRecords(
      domain,
    )}`;

    if (this.jsonEnabled()) this.error(`${reason}\n\n${records}`);

    // Not part of the error, since oclif wraps errors to the terminal's width and people copy
    // the records into their DNS provider.
    spinner.stop("not verified");
    this.logToStderr(`\n${records}\n`);
    this.error(reason);
  }

  summarize(domain: DomainData): string {
    switch (domain.status) {
      case "verified":
        return `Domain \`${domain.domain}\` is verified`;
      case "failed":
        return `Verifying \`${domain.domain}\` failed. Check the DNS records, then run this again`;
      default:
        return `Checking the DNS records of \`${domain.domain}\`. Run \`knock domain get ${domain.domain}\` later, or pass --wait`;
    }
  }
}

const isChecking = (domain: DomainData): boolean =>
  domain.status === "pending" || domain.status === "not_started";

const isAuthError = (error: unknown): boolean =>
  error instanceof ApiError && error.status === 401;

// Anything but an ApiError is a dropped connection.
const isRetryableError = (error: unknown): boolean => {
  if (!(error instanceof ApiError)) return true;

  const { status = 0 } = error;
  return status === 429 || status >= 500;
};

const formatRecords = (domain: DomainData): string =>
  domain.dns_records
    .map((record) => `  ${record.type} ${record.name} ${record.value}`)
    .join("\n");
