import * as path from "node:path";

import { expect, test } from "@oclif/test";
import * as fs from "fs-extra";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";
import { sandboxDir } from "@/lib/helpers/const";
import { SchemaData } from "@/lib/marshal/schema";

const userSchema: SchemaData = {
  item_type: "user",
  item_id: null,
  properties: [{ key: "email", type: "string", visible: true }],
};

const objectSchema: SchemaData = {
  item_type: "object",
  item_id: "accounts",
  properties: [{ key: "plan", type: "string", visible: true }],
};

const currCwd = process.cwd();

const validResp = (requiredPermissions: string[] = []) =>
  factory.resp({
    data: { valid: true, required_permissions: requiredPermissions },
  });

const setupWithValidateStub = (
  configure: (stub: sinon.SinonStub) => sinon.SinonStub = (stub) =>
    stub.resolves(validResp(["item_schemas:edit"])),
) =>
  test
    .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
    .stub(KnockApiV1.prototype, "validateSchema", configure);

const writeUserSchema = () =>
  fs.outputJsonSync(path.resolve(sandboxDir, "schemas", "user.json"), {
    $schema: "https://schemas.knock.app/cli/schema.json",
    ...userSchema,
    __readonly: { item_type: "user", item_id: null },
  });

const writeObjectSchema = () =>
  fs.outputJsonSync(
    path.resolve(sandboxDir, "schemas", "objects", "accounts.json"),
    objectSchema,
  );

describe("commands/schema/validate", () => {
  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
    process.chdir(sandboxDir);
  });

  afterEach(() => {
    process.chdir(currCwd);
    fs.removeSync(sandboxDir);
  });

  describe("given a user item type", () => {
    setupWithValidateStub()
      .do(writeUserSchema)
      .stdout()
      .command(["schema validate", "user"])
      .it("validates the file and shows the required permissions", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.validateSchema as sinon.SinonStub,
          sinon.match.any,
          "user",
          userSchema,
          sinon.match((value) => value === undefined, "undefined"),
        );
        expect(ctx.stdout).to.contain(
          "Successfully validated 1 schema file(s)",
        );
        expect(ctx.stdout).to.contain(
          "Required permissions: item_schemas:edit",
        );
      });
  });

  describe("given an object item type with a collection", () => {
    setupWithValidateStub((stub) => stub.resolves(validResp()))
      .do(writeObjectSchema)
      .stdout()
      .command(["schema validate", "object", "--collection", "accounts"])
      .it("validates the object schema", (ctx) => {
        sinon.assert.calledWith(
          KnockApiV1.prototype.validateSchema as sinon.SinonStub,
          sinon.match.any,
          "object",
          objectSchema,
          "accounts",
        );
        expect(ctx.stdout).to.contain(
          "Required permissions: none (no changes)",
        );
      });
  });

  describe("given the --all flag", () => {
    setupWithValidateStub()
      .do(() => {
        writeUserSchema();
        writeObjectSchema();
      })
      .stdout()
      .command(["schema validate", "--all"])
      .it("validates every local schema file", (ctx) => {
        sinon.assert.calledTwice(
          KnockApiV1.prototype.validateSchema as sinon.SinonStub,
        );
        expect(ctx.stdout).to.contain(
          "Successfully validated 2 schema file(s)",
        );
      });
  });

  describe("given the --all flag and an item type arg", () => {
    setupWithValidateStub()
      .stdout()
      .command(["schema validate", "user", "--all"])
      .catch((error) =>
        expect(error.message).to.contain(
          "itemType arg `user` cannot also be provided when using --all",
        ),
      )
      .it("errors without calling the API");
  });

  describe("given the --all flag and a --collection flag", () => {
    setupWithValidateStub()
      .stdout()
      .command(["schema validate", "--all", "--collection", "accounts"])
      .catch((error) =>
        expect(error.message).to.contain(
          "Flag --collection cannot be provided when using --all",
        ),
      )
      .it("errors without calling the API");
  });

  describe("given no schema files with --all", () => {
    setupWithValidateStub()
      .do(() => fs.ensureDirSync(path.resolve(sandboxDir, "schemas")))
      .stdout()
      .command(["schema validate", "--all"])
      .catch((error) => expect(error.message).to.contain("No schema files"))
      .it("errors without calling the API", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.validateSchema as sinon.SinonStub,
        );
      });
  });

  describe("given a missing schema file", () => {
    setupWithValidateStub()
      .stdout()
      .command(["schema validate", "tenant"])
      .catch((error) =>
        expect(error.message).to.contain("Cannot locate schema file"),
      )
      .it("errors without calling the API");
  });

  describe("given an API validation error for one file", () => {
    setupWithValidateStub((stub) =>
      stub
        .onFirstCall()
        .resolves(validResp())
        .onSecondCall()
        .resolves(
          factory.resp({
            status: 422,
            data: {
              message: "One or more parameters supplied were invalid",
              errors: ["duplicate property key: plan"],
            },
          }),
        ),
    )
      .do(() => {
        writeUserSchema();
        writeObjectSchema();
      })
      .stdout()
      .command(["schema validate", "--all"])
      .catch((error) => {
        expect(error.message).to.contain("accounts.json");
        expect(error.message).to.contain("duplicate property key: plan");
      })
      .it("reports the error against the file");
  });

  describe("given a 403 response", () => {
    setupWithValidateStub((stub) =>
      stub.resolves(
        factory.resp({
          status: 403,
          data: { message: "Insufficient permissions" },
        }),
      ),
    )
      .do(() => {
        writeUserSchema();
        writeObjectSchema();
      })
      .stdout()
      .command(["schema validate", "--all"])
      .catch((error) =>
        expect(error.message).to.contain("Insufficient permissions"),
      )
      .it("stops after the first file", () => {
        sinon.assert.calledOnce(
          KnockApiV1.prototype.validateSchema as sinon.SinonStub,
        );
      });
  });

  describe("given a --json flag", () => {
    setupWithValidateStub()
      .do(writeUserSchema)
      .stdout()
      .command(["schema validate", "user", "--json"])
      .it("prints the results as JSON", (ctx) => {
        const [result] = JSON.parse(ctx.stdout);
        expect(result).to.include({ item_type: "user", collection: null });
        expect(result.required_permissions).to.eql(["item_schemas:edit"]);
      });
  });

  describe("given a single file whose item_type disagrees with its path", () => {
    setupWithValidateStub()
      .do(() =>
        fs.outputJsonSync(path.resolve(sandboxDir, "schemas", "user.json"), {
          ...userSchema,
          item_type: "tenant",
        }),
      )
      .stdout()
      .command(["schema validate", "user"])
      .catch((error) =>
        expect(error.message).to.contain(
          "Schema file declares item_type `tenant` but its file path implies `user`",
        ),
      )
      .it("errors like --all does, without calling the API", () => {
        sinon.assert.notCalled(
          KnockApiV1.prototype.validateSchema as sinon.SinonStub,
        );
      });
  });

  describe("given a 2xx response with valid: false", () => {
    setupWithValidateStub((stub) =>
      stub.resolves(
        factory.resp({
          data: {
            valid: false,
            errors: [{ field: "properties[0].type", message: "unknown type" }],
          },
        }),
      ),
    )
      .do(writeUserSchema)
      .stdout()
      .command(["schema validate", "user"])
      .catch((error) => {
        expect(error.message).to.contain("Schema is invalid");
        expect(error.message).to.contain("unknown type");
      })
      .it("shows the returned errors");
  });

  describe("given a 422 for one file then a 403 for the next", () => {
    setupWithValidateStub((stub) =>
      stub
        .onFirstCall()
        .resolves(
          factory.resp({
            status: 422,
            data: {
              message: "One or more parameters supplied were invalid",
              errors: ["duplicate property key: plan"],
            },
          }),
        )
        .onSecondCall()
        .resolves(
          factory.resp({
            status: 403,
            data: { message: "Insufficient permissions" },
          }),
        ),
    )
      .do(() => {
        writeUserSchema();
        writeObjectSchema();
      })
      .stdout()
      .command(["schema validate", "--all"])
      .catch((error) => {
        expect(error.message).to.contain("duplicate property key: plan");
        expect(error.message).to.contain("Insufficient permissions");
      })
      .it("keeps the earlier error");
  });
});
