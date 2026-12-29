import { Args, ux } from "@oclif/core";

import BranchScopedCommand from "@/lib/branch-scoped-command";
import { browser } from "@/lib/helpers/browser";
import { ApiError } from "@/lib/helpers/error";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { viewPartialUrl } from "@/lib/urls";

export default class PartialOpen extends BranchScopedCommand<
  typeof PartialOpen
> {
  static summary = "Open a partial in the Knock dashboard.";

  static args = {
    partialKey: Args.string({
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
    const { partialKey } = this.props.args;
    const { environment, branch } = this.props.flags;

    const envOrBranch =
      branch ?? environment ?? (await this.apiV1.getDefaultEnvironmentSlug());

    const url = viewPartialUrl(
      this.sessionContext.dashboardOrigin,
      account_slug,
      envOrBranch,
      partialKey,
    );

    this.log(`‣ Opening partial \`${partialKey}\` in the Knock dashboard...`);
    this.log(`  ${url}`);

    await browser.openUrl(url);
  }
}
