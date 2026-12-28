import { Args, Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

type RevokeResult = {
  id: string;
  revoked: true;
};

export default class ApiKeyRevoke extends BaseCommand<typeof ApiKeyRevoke> {
  static summary = "Permanently revoke an API key.";

  static description =
    "The key stops working immediately, so anything still using it will fail. A revoked key can't be restored.";

  static flags = {
    environment: CustomFlags.environment,
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  static args = {
    id: Args.string({
      required: true,
      description:
        "The ID of the API key to revoke, as shown by `knock api-key list`.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<RevokeResult | void> {
    const { args, flags } = this.props;
    const scope = formatCommandScope(flags);

    if (this.jsonEnabled() && !flags.force) {
      this.error("Pass --force to revoke an API key when using --json.");
    }

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Revoke API key \`${args.id}\` in ${scope}? Anything still using it will fail, and this can't be undone.`,
        { requireInteractive: true },
      );
      if (!confirmed) this.error("Revoke cancelled.");
    }

    await withSpinner<void>(() => this.apiV1.revokeApiKey(this.props), {
      action: "‣ Revoking API key",
    });

    if (this.jsonEnabled()) return { id: args.id, revoked: true };

    this.log(`‣ Revoked API key \`${args.id}\` in ${scope}`);
  }
}
