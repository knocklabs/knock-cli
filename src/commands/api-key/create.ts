import { Flags } from "@oclif/core";

import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import { indentString } from "@/lib/helpers/string";
import { API_KEY_TYPES, CreatedApiKeyData } from "@/lib/marshal/api-key";

export default class ApiKeyCreate extends BaseCommand<typeof ApiKeyCreate> {
  static summary = "Create an API key in an environment.";

  static description =
    "Prints the new key, so store it somewhere safe. Later, `knock api-key list` only shows an obfuscated form of it.";

  static examples = [
    '<%= config.bin %> <%= command.id %> --name "Backend" --type secret --environment production',
  ];

  static flags = {
    environment: CustomFlags.environment,
    name: CustomFlags.nonEmptyStr({
      required: true,
      summary: "The name of the API key.",
    }),
    type: Flags.string({
      required: true,
      summary:
        "The type of the API key. Use a secret key on your server, and a public key in client-side code.",
      options: [...API_KEY_TYPES],
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<CreatedApiKeyData | void> {
    const { flags } = this.props;

    const { data } = await withSpinner<CreatedApiKeyData>(
      () => this.apiV1.createApiKey(this.props),
      { action: "‣ Creating API key" },
    );

    if (this.jsonEnabled()) return data;

    const scope = formatCommandScope(flags);
    this.log(`‣ Created ${data.type} API key \`${data.name}\` in ${scope}`);
    this.log(indentString(`ID: ${data.id}`, 4));
    this.log(indentString(`Key: ${data.key}`, 4));
    this.log(
      "\nStore this key now. `knock api-key list` only shows an obfuscated form of it.",
    );
  }
}
