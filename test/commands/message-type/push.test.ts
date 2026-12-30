import * as path from "node:path";

import * as fs from "fs-extra";
import { isEqual } from "lodash";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import MessageTypeValidate from "@/commands/message-type/validate";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { MESSAGE_TYPE_JSON, MessageTypeData } from "@/lib/marshal/message-type";
import { WithAnnotation } from "@/lib/marshal/shared/types";

import { expect, test } from "../../support/oclif-test";

const messageTypeJsonFile = "banner/message_type.json";

const mockMessageTypeData: MessageTypeData<WithAnnotation> = {
  key: "banner",
  valid: true,
  owner: "user",
  name: "Banner",
  variants: [
    {
      key: "default",
      name: "Default",
      fields: [
        {
          type: "text",
          key: "title",
          label: "Title",
          settings: {
            required: true,
            default: "",
          },
        },
      ],
    },
  ],
  preview: "<div>{{ title }}</div>",
  semver: "0.0.1",
  description: "My little banner",
  environment: "development",
  updated_at: "2023-10-02T19:24:48.714630Z",
  created_at: "2023-09-18T18:32:18.398053Z",
  sha: "<SOME_SHA>",
  __annotation: {
    extractable_fields: {
      preview: { default: true, file_ext: "html" },
    },
    readonly_fields: [
      "key",
      "valid",
      "owner",
      "environment",
      "semver",
      "created_at",
      "updated_at",
      "sha",
    ],
  },
};

const setupWithStub = (attrs = {}) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(MessageTypeValidate, "validateAll", (stub) => stub.resolves([]))
    .stub(KnockApiV1.prototype, "upsertMessageType", (stub) =>
      stub.resolves(factory.resp(attrs)),
    );

const currCwd = process.cwd();

describe("commands/message-type/push", () => {
  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
  });

  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  describe("given a message type directory exists, for the message type key", () => {
    beforeEach(() => {
      const abspath = path.resolve(sandboxDir, messageTypeJsonFile);
      fs.outputJsonSync(abspath, {
        name: "Banner",
        description: "My little banner",
        variants: [
          {
            key: "default",
            name: "Default",
            fields: [
              {
                type: "text",
                key: "title",
                label: "Title",
              },
            ],
          },
        ],
        preview: "<div>{{ title }}</div>",
      });

      process.chdir(sandboxDir);
    });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "banner"])
      .it("calls apiV1 upsertMessageType with expected props", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.upsertMessageType as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, { messageTypeKey: "banner" }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                annotate: true,
              }),
          ),
          sinon.match((messageType) =>
            isEqual(messageType, {
              key: "banner",
              name: "Banner",
              description: "My little banner",
              variants: [
                {
                  key: "default",
                  name: "Default",
                  fields: [
                    {
                      type: "text",
                      key: "title",
                      label: "Title",
                    },
                  ],
                },
              ],
              preview: "<div>{{ title }}</div>",
            }),
          ),
        );
      });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "banner", "--force"])
      .it("calls apiV1 upsertMessageType with force flag, if provided", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.upsertMessageType as any,
          sinon.match(
            ({ args, flags }) =>
              isEqual(args, { messageTypeKey: "banner" }) &&
              isEqual(flags, {
                "service-token": "valid-token",
                force: true,
                annotate: true,
              }),
          ),
          sinon.match((messageType) =>
            isEqual(messageType, {
              key: "banner",
              name: "Banner",
              description: "My little banner",
              variants: [
                {
                  key: "default",
                  name: "Default",
                  fields: [
                    {
                      type: "text",
                      key: "title",
                      label: "Title",
                    },
                  ],
                },
              ],
              preview: "<div>{{ title }}</div>",
            }),
          ),
        );
      });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command([
        "message-type push",
        "banner",
        "--commit",
        "-m",
        "this is a commit comment!",
      ])
      .it(
        "calls apiV1 upsertMessageType with commit flags, if provided",
        () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.upsertMessageType as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, { messageTypeKey: "banner" }) &&
                isEqual(flags, {
                  "service-token": "valid-token",
                  commit: true,
                  "commit-message": "this is a commit comment!",
                  annotate: true,
                }),
            ),
            sinon.match((messageType) =>
              isEqual(messageType, {
                key: "banner",
                name: "Banner",
                description: "My little banner",
                variants: [
                  {
                    key: "default",
                    name: "Default",
                    fields: [
                      {
                        type: "text",
                        key: "title",
                        label: "Title",
                      },
                    ],
                  },
                ],
                preview: "<div>{{ title }}</div>",
              }),
            ),
          );
        },
      );

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "banner"])
      .it(
        "writes the upserted message type data into message_type.json",
        () => {
          const abspath = path.resolve(sandboxDir, messageTypeJsonFile);
          const messageTypeJson = fs.readJsonSync(abspath);

          expect(messageTypeJson).to.eql({
            $schema: "https://schemas.knock.app/cli/message-type.json",
            name: "Banner",
            description: "My little banner",
            variants: [
              {
                key: "default",
                name: "Default",
                fields: [
                  {
                    type: "text",
                    key: "title",
                    label: "Title",
                    settings: {
                      required: true,
                      default: "",
                    },
                  },
                ],
              },
            ],
            "preview@": "preview.html",
            __readonly: {
              key: "banner",
              valid: true,
              owner: "user",
              semver: "0.0.1",
            },
          });
        },
      );

    describe("given a branch flag", () => {
      setupWithStub({ data: { message_type: mockMessageTypeData } })
        .stdout()
        .command([
          "message-type push",
          "banner",
          "--branch",
          "my-feature-branch-123",
        ])
        .it("calls apiV1 upsertMessageType with expected params", () => {
          sinon.assert.calledWith(
            KnockApiV1.prototype.upsertMessageType as any,
            sinon.match(
              ({ args, flags }) =>
                isEqual(args, { messageTypeKey: "banner" }) &&
                isEqual(flags, {
                  "service-token": "valid-token",
                  branch: "my-feature-branch-123",
                  annotate: true,
                }),
            ),
            sinon.match((messageType) =>
              isEqual(messageType, {
                key: "banner",
                name: "Banner",
                description: "My little banner",
                variants: [
                  {
                    key: "default",
                    name: "Default",
                    fields: [
                      {
                        type: "text",
                        key: "title",
                        label: "Title",
                      },
                    ],
                  },
                ],
                preview: "<div>{{ title }}</div>",
              }),
            ),
          );
        });
    });
  });

  describe("given a pulled message type file with a read-only semver", () => {
    beforeEach(() => {
      const abspath = path.resolve(sandboxDir, messageTypeJsonFile);
      fs.outputJsonSync(abspath, {
        name: "Banner",
        variants: [{ key: "default", name: "Default", fields: [] }],
        preview: "<div></div>",
        __readonly: { key: "banner", semver: "0.0.13" },
      });

      process.chdir(sandboxDir);
    });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "banner", "--commit", "--preserve-semver"])
      .it("sends the read-only semver with --preserve-semver", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.upsertMessageType as any,
          sinon.match(({ flags }) =>
            isEqual(flags, {
              "service-token": "valid-token",
              commit: true,
              "preserve-semver": true,
              annotate: true,
            }),
          ),
          sinon.match((messageType) =>
            isEqual(messageType, {
              key: "banner",
              name: "Banner",
              variants: [{ key: "default", name: "Default", fields: [] }],
              preview: "<div></div>",
              semver: "0.0.13",
            }),
          ),
        );
      });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "banner", "--commit"])
      .it("leaves the read-only semver out without --preserve-semver", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.upsertMessageType as any,
          sinon.match.any,
          sinon.match((messageType) =>
            isEqual(messageType, {
              key: "banner",
              name: "Banner",
              variants: [{ key: "default", name: "Default", fields: [] }],
              preview: "<div></div>",
            }),
          ),
        );
      });

    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stdout()
      .command(["message-type push", "banner", "--preserve-semver"])
      .catch((error) => expect(error.message).to.match(/--commit/))
      .it("requires --commit with --preserve-semver");
  });

  describe("given a message type file without a semver", () => {
    beforeEach(() => {
      const abspath = path.resolve(sandboxDir, messageTypeJsonFile);
      fs.outputJsonSync(abspath, {
        name: "Banner",
        variants: [{ key: "default", name: "Default", fields: [] }],
        preview: "<div></div>",
        __readonly: { key: "banner", semver: null },
      });

      process.chdir(sandboxDir);
    });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "banner", "--commit", "--preserve-semver"])
      .catch((error) =>
        expect(error.message).to.match(/no committed semver.*\n\s+banner/s),
      )
      .it("errors with --preserve-semver instead of pushing", () => {
        sinon.assert.notCalled(KnockApiV1.prototype.upsertMessageType as any);
      });
  });

  describe("given a message_type.json file with syntax errors", () => {
    beforeEach(() => {
      const abspath = path.resolve(sandboxDir, messageTypeJsonFile);
      fs.outputFileSync(abspath, '{"name":"Welcome",}');

      process.chdir(sandboxDir);
    });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "banner"])
      .catch((error) => expect(error.message).to.match(/JsonSyntaxError/))
      .it("throws an error");
  });

  describe("given a message_type.json file, with data errors", () => {
    beforeEach(() => {
      const abspath = path.resolve(sandboxDir, messageTypeJsonFile);
      fs.outputJsonSync(abspath, { name: 1242 });

      process.chdir(sandboxDir);
    });

    setupWithStub({
      status: 422,
      data: { errors: [{ field: "name", message: "must be a string" }] },
    })
      .stdout()
      .command(["message-type push", "banner"])
      .catch((error) =>
        expect(error.message).to.match(
          /JsonDataError.*"name" must be a string/,
        ),
      )
      .it("throws an error");
  });

  describe("given a nonexistent message type directory", () => {
    beforeEach(() => {
      process.chdir(sandboxDir);
    });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "does-not-exist"])
      .catch((error) =>
        expect(error.message).to.match(
          /^Cannot locate a message type directory/,
        ),
      )
      .it("throws an error");
  });

  describe("given no message type key arg or --all flag", () => {
    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given both message type key arg and --all flag", () => {
    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "banner", "--all"])
      .exit(2)
      .it("exits with status 2");
  });

  describe("given --all and multiple message types", () => {
    const indexDirPath = path.resolve(sandboxDir, "message-types");

    beforeEach(() => {
      const bannerMessageTypeJson = path.resolve(
        indexDirPath,
        "banner",
        MESSAGE_TYPE_JSON,
      );
      fs.outputJsonSync(bannerMessageTypeJson, {
        name: "Banner",
        variants: [
          {
            key: "default",
            name: "Default",
            fields: [
              {
                type: "text",
                key: "title",
                label: "Title",
              },
            ],
          },
        ],
        preview: "<div>{{ title }}</div>",
      });

      const modalMessageTypeJson = path.resolve(
        indexDirPath,
        "modal",
        MESSAGE_TYPE_JSON,
      );
      fs.outputJsonSync(modalMessageTypeJson, {
        name: "Modal",
        variants: [
          {
            key: "default",
            name: "Default",
            fields: [
              {
                type: "text",
                key: "title",
                label: "Title",
              },
            ],
          },
        ],
        preview: "<div>{{ title }}</div>",
      });

      process.chdir(sandboxDir);
    });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command([
        "message-type push",
        "--all",
        "--message-types-dir",
        "message-types",
      ])
      .it("calls apiV1 upsertMessageType with expected props twice", () => {
        // Validate all first
        const stub1 = MessageTypeValidate.validateAll as any;
        sinon.assert.calledOnce(stub1);

        const stub2 = KnockApiV1.prototype.upsertMessageType as any;
        sinon.assert.calledTwice(stub2);

        const expectedFlags = {
          annotate: true,
          "service-token": "valid-token",
          all: true,
          "message-types-dir": {
            abspath: indexDirPath,
            exists: true,
          },
        };

        sinon.assert.calledWith(
          stub2.firstCall,
          sinon.match(({ flags }) => isEqual(flags, expectedFlags)),
          sinon.match((messageType) =>
            isEqual(messageType, {
              key: "banner",
              name: "Banner",
              variants: [
                {
                  key: "default",
                  name: "Default",
                  fields: [
                    {
                      type: "text",
                      key: "title",
                      label: "Title",
                    },
                  ],
                },
              ],
              preview: "<div>{{ title }}</div>",
            }),
          ),
        );

        sinon.assert.calledWith(
          stub2.secondCall,
          sinon.match(({ flags }) => isEqual(flags, expectedFlags)),
          sinon.match((messageType) =>
            isEqual(messageType, {
              key: "modal",
              name: "Modal",
              variants: [
                {
                  key: "default",
                  name: "Default",
                  fields: [
                    {
                      type: "text",
                      key: "title",
                      label: "Title",
                    },
                  ],
                },
              ],
              preview: "<div>{{ title }}</div>",
            }),
          ),
        );
      });
  });

  describe("with knock.json config", () => {
    const indexDirPath = path.resolve(
      sandboxDir,
      "my-resources",
      "message-types",
    );

    beforeEach(() => {
      // Create knock.json with knockDir config
      const configPath = path.resolve(sandboxDir, "knock.json");
      fs.writeJsonSync(configPath, { knockDir: "my-resources" });

      const bannerMessageTypeJson = path.resolve(
        indexDirPath,
        "banner",
        MESSAGE_TYPE_JSON,
      );
      fs.outputJsonSync(bannerMessageTypeJson, {
        name: "Banner",
        variants: [
          {
            key: "default",
            name: "Default",
            fields: [
              {
                type: "text",
                key: "title",
                label: "Title",
              },
            ],
          },
        ],
        preview: "<div>{{ title }}</div>",
      });

      process.chdir(sandboxDir);
    });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command(["message-type push", "--all"])
      .it("uses message types directory from knock.json knockDir", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.upsertMessageType as any,
          sinon.match(
            ({ flags }) =>
              flags["service-token"] === "valid-token" && flags.all === true,
          ),
          sinon.match((messageType) => messageType.key === "banner"),
        );
      });
  });

  describe("with knock.json and --message-types-dir flag", () => {
    const flagIndexDirPath = path.resolve(sandboxDir, "flag-message-types");

    beforeEach(() => {
      // Create knock.json with knockDir config
      const configPath = path.resolve(sandboxDir, "knock.json");
      fs.writeJsonSync(configPath, { knockDir: "config-resources" });

      const bannerMessageTypeJson = path.resolve(
        flagIndexDirPath,
        "banner",
        MESSAGE_TYPE_JSON,
      );
      fs.outputJsonSync(bannerMessageTypeJson, {
        name: "Banner",
        variants: [
          {
            key: "default",
            name: "Default",
            fields: [
              {
                type: "text",
                key: "title",
                label: "Title",
              },
            ],
          },
        ],
        preview: "<div>{{ title }}</div>",
      });

      process.chdir(sandboxDir);
    });

    setupWithStub({ data: { message_type: mockMessageTypeData } })
      .stdout()
      .command([
        "message-type push",
        "--all",
        "--message-types-dir",
        "flag-message-types",
      ])
      .it("flag takes precedence over knock.json", () => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.upsertMessageType as any,
          sinon.match(
            ({ flags }) =>
              flags["message-types-dir"].abspath === flagIndexDirPath &&
              flags["message-types-dir"].exists === true,
          ),
          sinon.match((messageType) => messageType.key === "banner"),
        );
      });
  });
});
