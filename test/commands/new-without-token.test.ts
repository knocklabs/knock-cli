import * as path from "node:path";

import * as fs from "fs-extra";

import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { UserConfigStore } from "@/lib/user-config";

import { expect, test } from "../support/oclif-test";

const currCwd = process.cwd();

const withoutToken = () =>
  test
    .env({ KNOCK_SERVICE_TOKEN: undefined })
    .stub(UserConfigStore.prototype, "load", (stub) => stub.resolves({}))
    .stub(UserConfigStore.prototype, "get", (stub) => stub.returns({}))
    .stub(KnockApiV1.prototype, "listAllChannels", (stub) =>
      stub.rejects(new Error("should not call the api")),
    )
    .stdout();

const named = ["--key", "foo", "--name", "Foo", "--force"];

// [command, args, the file it writes, whether it has a --push flag]
const COMMANDS: [string, string[], string, boolean][] = [
  ["audience new", [...named, "--type", "static"], "foo/audience.json", true],
  [
    "broadcast new",
    [...named, "--steps", "email"],
    "foo/broadcast.json",
    false,
  ],
  ["goal new", ["foo"], "foo/goal.json", false],
  ["layout new", named, "foo/layout.json", true],
  ["message-type new", named, "foo/message_type.json", true],
  ["partial new", [...named, "--type", "html"], "foo/partial.json", true],
  ["reusable-request new", named, "foo/reusable_request.json", true],
  [
    "variable new",
    ["--key", "foo", "--type", "public", "--force"],
    "variables.json",
    true,
  ],
  ["workflow new", [...named, "--steps", "email"], "foo/workflow.json", true],
];

describe("new commands without a token", () => {
  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
    process.chdir(sandboxDir);
  });
  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  for (const [command, args, file, hasPush] of COMMANDS) {
    withoutToken()
      .command([command, ...args])
      .it(`${command} writes ${file}`, () => {
        expect(fs.pathExistsSync(path.resolve(sandboxDir, file))).to.equal(
          true,
        );
      });

    if (!hasPush) continue;

    withoutToken()
      .command([command, ...args, "--push"])
      .catch((error) =>
        expect(error.message).to.contain("Authentication required."),
      )
      .it(`${command} --push asks for a token before writing files`, () => {
        expect(fs.readdirSync(sandboxDir)).to.eql([]);
      });
  }

  withoutToken()
    .command(["broadcast new", ...named, "--steps", "email"])
    .it("broadcast new uses a placeholder channel key", (ctx) => {
      const { steps } = fs.readJsonSync(
        path.resolve(sandboxDir, "foo/broadcast.json"),
      );
      expect(steps[0].channel_key).to.equal("<EMAIL CHANNEL KEY>");
      expect(ctx.stdout).to.contain("Replace any placeholder channel keys");
    });

  withoutToken()
    .command(["guide new", ...named, "--message-type", "banner"])
    .catch((error) =>
      expect(error.message).to.contain("Authentication required."),
    )
    .it("guide new asks for a token to look up a message type");
});
