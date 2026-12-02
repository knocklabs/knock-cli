import auth from "@/lib/auth";
import BaseCommand from "@/lib/base-command";
import { spinner } from "@/lib/helpers/ux";
import { KnockRegion, REGION_SITES, siteFromAccessToken } from "@/lib/sites";
import { DEFAULT_DASHBOARD_URL } from "@/lib/urls";

export default class Login extends BaseCommand<typeof Login> {
  protected requiresAuth = false;

  static summary = "Log in with a Knock user account.";

  public async run(): Promise<void> {
    const { flags } = this.props;

    if (flags["service-token"]) {
      this.log("Service token provided, skipping login.");
      return;
    }

    spinner.start("‣ Authenticating with Knock...");

    // Every site signs in through the US, so a previous session's site must not pick the page.
    const resp = await auth.waitForAccessToken(
      this.chosenOrigins().dashboardOrigin ?? DEFAULT_DASHBOARD_URL,
      this.sessionContext.authOrigin,
      auth.apiResource(this.sessionContext.apiOrigin),
    );

    spinner.stop();

    // The token's account claim names its site. --region wins, since tokens issued before a
    // site switched to the shared AuthKit don't name one. Origins the user set by flag or
    // config still win over the session's site when commands run.
    const region = flags.region as KnockRegion | undefined;
    const siteId = region
      ? REGION_SITES[region]
      : siteFromAccessToken(resp.accessToken);

    await this.configStore.set({
      userSession: { ...resp, ...(siteId ? { siteId } : {}) },
    });

    this.log("‣ Successfully authenticated with Knock.");
  }
}
