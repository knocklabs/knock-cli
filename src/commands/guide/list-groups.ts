import * as ApiV1 from "@/lib/api-v1";
import BranchScopedCommand from "@/lib/branch-scoped-command";
import { formatCommandScope } from "@/lib/helpers/command";
import { formatDate } from "@/lib/helpers/date";
import { withSpinner } from "@/lib/helpers/request";
import { table } from "@/lib/helpers/table";
import { countGuides, formatDisplayInterval } from "@/lib/marshal/guide-group";

export default class GuideListGroups extends BranchScopedCommand<
  typeof GuideListGroups
> {
  static summary = "Display all guide groups for an environment.";

  static description =
    "Each environment has one guide group, with the key `default`. It sets the order guides are shown in and how long to wait between throttled guides.";

  static enableJsonFlag = true;

  async run(): Promise<ApiV1.ListGuideGroupResp | void> {
    const resp = await withSpinner<ApiV1.ListGuideGroupResp>(() =>
      this.apiV1.listGuideGroups(this.props),
    );

    const { flags } = this.props;
    if (flags.json) return resp.data;

    this.render(resp.data);
  }

  render(data: ApiV1.ListGuideGroupResp): void {
    const { entries } = data;

    const scope = formatCommandScope(this.props.flags);
    const noun = entries.length === 1 ? "guide group" : "guide groups";
    this.log(`‣ Showing ${entries.length} ${noun} in ${scope}\n`);

    if (entries.length === 0) {
      this.log(
        "  No guide groups found. A guide group is created once the project has an in-app guide channel.\n",
      );
      return;
    }

    table(entries, {
      key: {
        header: "Key",
      },
      name: {
        header: "Name",
      },
      display_interval: {
        header: "Display interval",
        get: (entry) => formatDisplayInterval(entry.display_interval),
      },
      guides: {
        header: "Guides",
        get: (entry) =>
          `${countGuides(entry)} (${
            entry.display_sequence.unthrottled.length
          } unthrottled)`,
      },
      updated_at: {
        header: "Updated at",
        get: (entry) => formatDate(entry.updated_at),
      },
    });
  }
}
