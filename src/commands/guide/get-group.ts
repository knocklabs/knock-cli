import { Args, ux } from "@oclif/core";

import * as ApiV1 from "@/lib/api-v1";
import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { formatDateTime } from "@/lib/helpers/date";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import {
  formatDisplayInterval,
  formatGuideKeys,
} from "@/lib/marshal/guide-group";

export default class GuideGetGroup extends BaseCommand<typeof GuideGetGroup> {
  static summary = "Display a single guide group from an environment.";

  static description =
    "Shows the group's display interval, preview URL, and display sequence. The display sequence lists every guide in the environment that isn't archived, unthrottled guides first.";

  static flags = {
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
  };

  static args = {
    guideGroupKey: Args.string({
      required: true,
      description:
        "The key of the guide group. Each environment has `default`.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.GetGuideGroupResp | void> {
    const resp = await withSpinner<ApiV1.GetGuideGroupResp>(() =>
      this.apiV1.getGuideGroup(this.props),
    );

    const { flags } = this.props;
    if (flags.json) return resp.data;

    this.render(resp.data);
  }

  render(guideGroup: ApiV1.GetGuideGroupResp): void {
    const scope = formatCommandScope(this.props.flags);
    this.log(`‣ Showing guide group \`${guideGroup.key}\` in ${scope}\n`);

    const { unthrottled, throttled } = guideGroup.display_sequence;

    const rows = [
      { key: "Name", value: guideGroup.name },
      { key: "Key", value: guideGroup.key },
      {
        key: "Display interval",
        value: formatDisplayInterval(guideGroup.display_interval),
      },
      { key: "Preview URL", value: guideGroup.preview_url || "-" },
      { key: "Unthrottled guides", value: formatGuideKeys(unthrottled) },
      { key: "Throttled guides", value: formatGuideKeys(throttled) },
      { key: "Created at", value: formatDateTime(guideGroup.created_at) },
      { key: "Updated at", value: formatDateTime(guideGroup.updated_at) },
    ];

    ux.table(rows, {
      key: {
        header: "Guide group",
        minWidth: 24,
      },
      value: {
        header: "",
        minWidth: 24,
      },
    });

    this.log("");
  }
}
