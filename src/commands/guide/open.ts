import { Args, ux } from "@oclif/core";

import BranchScopedCommand from "@/lib/branch-scoped-command";
import { browser } from "@/lib/helpers/browser";
import { ApiError } from "@/lib/helpers/error";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { viewGuideUrl } from "@/lib/urls";

export default class GuideOpen extends BranchScopedCommand<typeof GuideOpen> {
  static summary = "Open a guide in the Knock dashboard.";

  static args = {
    guideKey: Args.string({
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
    const { guideKey } = this.props.args;
    const { environment, branch } = this.props.flags;

    const envOrBranch =
      branch ?? environment ?? (await this.apiV1.getDefaultEnvironmentSlug());

    const url = viewGuideUrl(
      this.sessionContext.dashboardOrigin,
      account_slug,
      envOrBranch,
      guideKey,
    );

    this.log(`‣ Opening guide \`${guideKey}\` in the Knock dashboard...`);
    this.log(`  ${url}`);

    await browser.openUrl(url);
  }
}
