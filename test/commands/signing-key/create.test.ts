import { generateKeyPairSync } from "node:crypto";
import * as path from "node:path";

import { Config } from "@oclif/core";
import enquirer from "enquirer";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { terminal } from "@/lib/helpers/ux";

import { expect, test } from "../../support/oclif-test";

const ID = "0b1d6f0e-3f0b-4f0a-9d5c-1f2e3d4c5b6a";
const CREATED_AT = "2026-12-28T00:00:00Z";

const encoding = {
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
} as const;
const { publicKey: PUBLIC_KEY, privateKey: PRIVATE_KEY } = generateKeyPairSync(
  "rsa",
  { modulusLength: 2048, ...encoding },
);
const { publicKey: EC_PUBLIC_KEY } = generateKeyPairSync("ec", {
  namedCurve: "P-256",
  ...encoding,
});
const MISLABELLED_KEY = PRIVATE_KEY.replaceAll("PRIVATE KEY", "PUBLIC KEY");

const pemBody = (pem: string) => pem.replace(/-{5}[^-]+-{5}|\s/g, "");
const toPublicPem = (body: string) =>
  `-----BEGIN PUBLIC KEY-----\n${body}\n-----END PUBLIC KEY-----\n`;

const PUBLIC_DER = Buffer.from(pemBody(PUBLIC_KEY), "base64");
// Two keys in one PEM block, joined before and after they're encoded as base64.
const TWO_KEYS_DER = toPublicPem(
  Buffer.concat([PUBLIC_DER, PUBLIC_DER]).toString("base64"),
);
const TWO_KEYS_BASE64 = toPublicPem(pemBody(PUBLIC_KEY) + pemBody(PUBLIC_KEY));

const generated = { id: ID, private_key: PRIVATE_KEY, created_at: CREATED_AT };
const imported = { id: ID, created_at: CREATED_AT };

const keyFile = path.resolve(sandboxDir, "key.pem");

const createStub = () =>
  KnockApiV1.prototype.createSigningKey as sinon.SinonStub;

const withResp = (data: unknown) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "createSigningKey", (stub) =>
      stub.resolves(factory.resp({ status: 201, data })),
    );

const CREATE = ["signing-key create", "--environment", "staging"];

describe("commands/signing-key/create", () => {
  before(async () => {
    await Config.load(process.cwd());
  });

  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
  });

  afterEach(() => {
    fs.removeSync(sandboxDir);
  });

  withResp(generated)
    .stdout()
    .command([...CREATE, "--force"])
    .it("generates a key and prints the private key once", (ctx) => {
      sinon.assert.calledWith(
        createStub(),
        sinon.match({ flags: { environment: "staging" } }),
      );
      expect(createStub().firstCall.args[1]).to.equal(undefined);
      expect(ctx.stdout).to.contain("Created signing key in `staging`");
      expect(ctx.stdout).to.contain(`\n${PRIVATE_KEY}`);
      expect(ctx.stdout).to.contain("Knock won't show it again");
    });

  withResp(generated)
    .stdout()
    .command([...CREATE, "--force", "--json"])
    .it("returns only the response with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout)).to.eql(generated);
    });

  withResp(generated)
    .env({ KNOCK_SERVICE_TOKEN: "valid-token", KNOCK_CONTENT_TYPE: "json" })
    .stdout()
    .command([...CREATE, "--force"])
    .it("returns the response when JSON is on by env var", (ctx) => {
      expect(JSON.parse(ctx.stdout)).to.eql(generated);
    });

  withResp(imported)
    .do(() => fs.writeFileSync(keyFile, PUBLIC_KEY))
    .stdout()
    .command([...CREATE, "--force", "--public-key-file", keyFile])
    .it("sends the public key from the file", (ctx) => {
      sinon.assert.calledWith(createStub(), sinon.match.any, PUBLIC_KEY);
      expect(ctx.stdout).to.not.contain("private key");
    });

  for (const [title, contents, error] of [
    ["has a private key", PRIVATE_KEY, /Nothing was sent/],
    [
      "has a private key labelled as public",
      MISLABELLED_KEY,
      /Nothing was sent/,
    ],
    ["has an EC public key", EC_PUBLIC_KEY, /Nothing was sent/],
    ["has two keys in one PEM block", TWO_KEYS_DER, /Nothing was sent/],
    ["has two joined base64 keys", TWO_KEYS_BASE64, /Nothing was sent/],
    ["has both keys", PUBLIC_KEY + PRIVATE_KEY, /Nothing was sent/],
    ["has a key with no PEM header", "MIIEvQIBADAN\n", /Nothing was sent/],
    ["has a private JWK", '{"kty":"RSA","d":"abc"}', /Nothing was sent/],
    ["is blank", " \n", /Nothing was sent/],
    ["is missing", undefined, /Cannot find a public key file/],
  ] as [string, string | undefined, RegExp][]) {
    withResp(imported)
      .do(() => {
        if (contents !== undefined) fs.writeFileSync(keyFile, contents);
      })
      .stdout()
      .command([...CREATE, "--force", "--public-key-file", keyFile])
      .catch(error)
      .it(`does not make the request when the file ${title}`, () => {
        sinon.assert.notCalled(createStub());
      });
  }

  withResp(generated)
    .stub(terminal, "isInteractive", (stub) => stub.returns(true))
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.resolves({ input: true }),
    )
    .stdout()
    .command(CREATE)
    .it("creates the key once confirmed", () => {
      sinon.assert.calledOnce(createStub());
    });

  withResp(generated)
    .stub(terminal, "isInteractive", (stub) => stub.returns(true))
    .stub(enquirer.prototype, "prompt", (stub) =>
      stub.resolves({ input: false }),
    )
    .stdout()
    .command(CREATE)
    .catch(/Create cancelled/)
    .it("does not create the key when declined", () => {
      sinon.assert.notCalled(createStub());
    });

  withResp(generated)
    .stdout()
    .command([...CREATE, "--json"])
    .it("asks for --force with --json", (ctx) => {
      expect(JSON.parse(ctx.stdout).error.message).to.contain("Pass --force");
      sinon.assert.notCalled(createStub());
    });

  withResp(generated)
    .command(["signing-key create", "--force"])
    .exit(2)
    .it("requires an environment", () => {
      sinon.assert.notCalled(createStub());
    });
});
