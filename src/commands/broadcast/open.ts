import { Args, ux } from "@oclif/core";

import BranchScopedCommand from "@/lib/branch-scoped-command";
import { browser } from "@/lib/helpers/browser";
import { ApiError } from "@/lib/helpers/error";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { viewBroadcastUrl } from "@/lib/urls";

export default class BroadcastOpen extends BranchScopedCommand<
  typeof BroadcastOpen
> {
  static summary = "Open a broadcast in the Knock dashboard.";

  static args = {
    broadcastKey: Args.string({
      required: true,
    }),
  };

  async run(): Promise<void> {
    const whoamiResp = await this.apiV1.whoami();

    if (!isSuccessResp(whoamiResp)) {
      const message = formatErrorRespMessage(whoamiResp);
      ux.error(new ApiError(message));
    }

    const { account_slug } = whoamiResp.data;
    const { broadcastKey } = this.props.args;
    const { environment, branch } = this.props.flags;

    const envOrBranch =
      branch ?? environment ?? (await this.apiV1.getDefaultEnvironmentSlug());

    const url = viewBroadcastUrl(
      this.sessionContext.dashboardOrigin,
      account_slug,
      envOrBranch,
      broadcastKey,
    );

    this.log(
      `‣ Opening broadcast \`${broadcastKey}\` in the Knock dashboard...`,
    );
    this.log(`  ${url}`);

    await browser.openUrl(url);
  }
}
