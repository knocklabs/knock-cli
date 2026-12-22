import { Args, ux } from "@oclif/core";

import BranchScopedCommand from "@/lib/branch-scoped-command";
import { browser } from "@/lib/helpers/browser";
import { ApiError } from "@/lib/helpers/error";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { viewLayoutUrl } from "@/lib/urls";

export default class LayoutOpen extends BranchScopedCommand<typeof LayoutOpen> {
  static summary = "Open a layout in the Knock dashboard.";

  static args = {
    layoutKey: Args.string({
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
    const { layoutKey } = this.props.args;
    const { environment, branch } = this.props.flags;

    const envOrBranch =
      branch ?? environment ?? (await this.apiV1.getDefaultEnvironmentSlug());

    const url = viewLayoutUrl(
      this.sessionContext.dashboardOrigin,
      account_slug,
      envOrBranch,
      layoutKey,
    );

    this.log(`‣ Opening layout \`${layoutKey}\` in the Knock dashboard...`);
    this.log(`  ${url}`);

    await browser.openUrl(url);
  }
}
