import auth from "@/lib/auth";
import BaseCommand from "@/lib/base-command";
import { spinner } from "@/lib/helpers/ux";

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
      auth.apiResource(this.sessionContext.apiOrigin),
    );

    spinner.stop();

    await this.configStore.set({ userSession: resp });

    this.log("‣ Successfully authenticated with Knock.");
  }
}
