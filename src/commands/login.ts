import auth from "@/lib/auth";
import BaseCommand from "@/lib/base-command";
import { spinner } from "@/lib/helpers/ux";
import { isSiteApiOrigin, KNOCK_SITES, siteFromAccessToken } from "@/lib/sites";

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

    const resp = await auth.waitForAccessToken(
      this.sessionContext.dashboardOrigin,
      this.sessionContext.authOrigin,
    );

    spinner.stop();

    // Every site signs in through the same AuthKit, so the token decides which site's
    // API to call. An origin the user set themselves, by flag or config, wins.
    const siteId = siteFromAccessToken(resp.accessToken);
    const followSite =
      siteId !== undefined &&
      !flags["api-origin"] &&
      isSiteApiOrigin(this.configStore.get().apiOrigin);

    await this.configStore.set(
      followSite
        ? { userSession: resp, ...KNOCK_SITES[siteId] }
        : { userSession: resp },
    );

    this.log("‣ Successfully authenticated with Knock.");
  }
}
