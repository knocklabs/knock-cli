import BaseCommand from "@/lib/base-command";
import { spinner } from "@/lib/helpers/ux";

export default class Logout extends BaseCommand<typeof Logout> {
  protected requiresAuth = false;

  static summary =
    "Log out of a Knock user account, and remove any service token saved by `knock signup`.";

  public async run(): Promise<void> {
    const { flags } = this.props;

    if (flags["service-token"]) {
      this.log("Service token provided, skipping logout.");
      return;
    }

    const { serviceToken } = this.configStore.get();

    spinner.start("‣ Logging out of Knock...");

    // A token saved by `knock signup` stops working once its account expires,
    // and signup won't replace it, so logging out removes it too.
    await this.configStore.set({
      userSession: undefined,
      serviceToken: undefined,
    });

    spinner.stop();

    if (serviceToken) {
      this.log("‣ Removed the service token saved in your Knock config.");
    }

    this.log("‣ Successfully logged out of Knock. See you around.");
  }
}
