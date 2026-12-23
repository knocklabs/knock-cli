import { Args, ux } from "@oclif/core";

import BranchScopedCommand from "@/lib/branch-scoped-command";
import { browser } from "@/lib/helpers/browser";
import { ApiError } from "@/lib/helpers/error";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { viewMessageTypeUrl } from "@/lib/urls";

export default class MessageTypeOpen extends BranchScopedCommand<
  typeof MessageTypeOpen
> {
  static summary = "Open a message type in the Knock dashboard.";

  static args = {
    messageTypeKey: Args.string({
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
    const { messageTypeKey } = this.props.args;
    const { environment, branch } = this.props.flags;

    const envOrBranch =
      branch ?? environment ?? (await this.apiV1.getDefaultEnvironmentSlug());

    const url = viewMessageTypeUrl(
      this.sessionContext.dashboardOrigin,
      account_slug,
      envOrBranch,
      messageTypeKey,
    );

    this.log(
      `‣ Opening message type \`${messageTypeKey}\` in the Knock dashboard...`,
    );
    this.log(`  ${url}`);

    await browser.openUrl(url);
  }
}
