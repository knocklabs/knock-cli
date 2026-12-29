import { createPublicKey } from "node:crypto";

import { Flags } from "@oclif/core";
import * as fs from "fs-extra";

import BaseCommand from "@/lib/base-command";
import { formatCommandScope } from "@/lib/helpers/command";
import * as CustomFlags from "@/lib/helpers/flag";
import { withSpinner } from "@/lib/helpers/request";
import { indentString } from "@/lib/helpers/string";
import { promptToConfirm } from "@/lib/helpers/ux";
import { CreatedSigningKeyData } from "@/lib/marshal/signing-key";

// A single PEM block, with no other text around it.
const PUBLIC_KEY_PEM =
  /^-{5}BEGIN PUBLIC KEY-{5}\r?\n([\d\s+/=A-Za-z]+)-{5}END PUBLIC KEY-{5}$/;

/*
 * Returns the RSA public key in a PEM file, encoded again from the parsed key, or undefined if
 * the file holds anything else. So whatever is labelled as a public key, no private key gets out.
 */
const parsePublicKey = (contents: string): string | undefined => {
  const base64 = contents.trim().match(PUBLIC_KEY_PEM)?.[1];
  if (!base64) return undefined;

  try {
    const key = createPublicKey({
      key: Buffer.from(base64, "base64"),
      format: "der",
      type: "spki",
    });
    if (key.asymmetricKeyType !== "rsa") return undefined;

    // The parser ignores anything after the first key, so check that the key is all there is.
    const der = key.export({ format: "der", type: "spki" });
    if (der.toString("base64") !== base64.replace(/\s/g, "")) return undefined;

    return key.export({ format: "pem", type: "spki" }).toString();
  } catch {
    return undefined;
  }
};

export default class SigningKeyCreate extends BaseCommand<
  typeof SigningKeyCreate
> {
  static summary =
    "Create a signing key in an environment, replacing its current one.";

  static description = `
By default, Knock generates the key pair and this prints the private key. That is
the only time it's shown. To keep the private key out of Knock, generate the key
pair yourself and pass the public key with --public-key-file.

User tokens signed with the previous private key may stop being accepted, or may
keep working for a while. If a private key has leaked, contact support to fully
revoke it.
`.trim();

  static examples = [
    "<%= config.bin %> <%= command.id %> --environment development",
    "<%= config.bin %> <%= command.id %> --environment production --public-key-file ./public.pem",
  ];

  static flags = {
    environment: CustomFlags.nonEmptyStr({
      required: true,
      summary: "The environment to create the signing key in.",
    }),
    "public-key-file": CustomFlags.filePath({
      summary:
        "A file with the PEM-encoded RSA public key to use, instead of having Knock generate a key pair.",
    }),
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  static enableJsonFlag = true;

  async run(): Promise<CreatedSigningKeyData | void> {
    const { flags } = this.props;
    const scope = formatCommandScope(flags);

    if (this.jsonEnabled() && !flags.force) {
      this.error("Pass --force to create a signing key with JSON output.");
    }

    // Read the file first, so a bad one fails before the prompt.
    const publicKey = await this.readPublicKey();

    if (!flags.force) {
      const confirmed = await promptToConfirm(
        `Create a signing key in ${scope}? This replaces its current signing key, if it has one, and user tokens signed with that key may stop being accepted.`,
        { requireInteractive: true },
      );
      if (!confirmed) this.error("Create cancelled.");
    }

    const { data } = await withSpinner<CreatedSigningKeyData>(
      () => this.apiV1.createSigningKey(this.props, publicKey),
      { action: "‣ Creating signing key" },
    );

    if (this.jsonEnabled()) return data;

    this.log(`‣ Created signing key in ${scope}`);
    this.log(indentString(`ID: ${data.id}`, 4));

    if (data.private_key) {
      // Not indented, so it can be copied as is.
      this.log(`\n${data.private_key}`);
      this.log("Store this private key now. Knock won't show it again.");
    }

    this.log(
      "It can take a short time before tokens signed with the new key are accepted.",
    );
  }

  private async readPublicKey(): Promise<string | undefined> {
    const file = this.props.flags["public-key-file"];
    if (!file) return undefined;

    if (!file.exists) {
      this.error(`Cannot find a public key file at ${file.abspath}.`);
    }

    const publicKey = parsePublicKey(await fs.readFile(file.abspath, "utf8"));

    // The file could hold a private key by mistake, and a private key that was sent would have
    // to be treated as exposed.
    if (!publicKey) {
      this.error(
        `${file.abspath} must contain only a PEM-encoded RSA public key (BEGIN PUBLIC KEY). Nothing was sent to Knock.`,
      );
    }

    return publicKey;
  }
}
