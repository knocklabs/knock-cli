import * as path from "node:path";

import * as fs from "fs-extra";

import { sandboxDir } from "@/lib/helpers/const";
import {
  findAndReadProjectConfig,
  getResourceKeyFilter,
  readProjectConfig,
} from "@/lib/helpers/project-config";

import { expect } from "../../support/oclif-test";

describe("lib/helpers/project-config", () => {
  const configPath = path.resolve(sandboxDir, "knock.json");

  beforeEach(() => {
    fs.removeSync(sandboxDir);
    fs.ensureDirSync(sandboxDir);
  });

  after(() => {
    fs.removeSync(sandboxDir);
  });

  describe("readProjectConfig", () => {
    it("reads include and exclude lists per resource type", async () => {
      fs.writeJsonSync(configPath, {
        knockDir: "knock",
        workflows: { exclude: ["foo"] },
        "message-types": { include: ["banner"] },
      });

      const config = await readProjectConfig(configPath);

      expect(config.workflows).to.eql({ exclude: ["foo"] });
      expect(config["message-types"]).to.eql({ include: ["banner"] });
    });

    it("throws a readable error for an unknown filter property", async () => {
      fs.writeJsonSync(configPath, {
        knockDir: "knock",
        workflows: { exlude: ["foo"] },
      });

      let error: Error | undefined;
      try {
        await readProjectConfig(configPath);
      } catch (error_) {
        error = error_ as Error;
      }

      expect(error?.message).to.contain(`Invalid knock.json at ${configPath}`);
      expect(error?.message).to.contain("exlude");
    });

    it("throws a readable error when a list is not an array", async () => {
      fs.writeJsonSync(configPath, {
        knockDir: "knock",
        workflows: { exclude: "foo" },
      });

      let error: Error | undefined;
      try {
        await readProjectConfig(configPath);
      } catch (error_) {
        error = error_ as Error;
      }

      expect(error?.message).to.contain("workflows.exclude");
    });
  });

  describe("findAndReadProjectConfig", () => {
    const currCwd = process.cwd();

    beforeEach(() => {
      const subDir = path.resolve(sandboxDir, "packages", "app");
      fs.ensureDirSync(subDir);
      process.chdir(subDir);
    });

    afterEach(() => {
      process.chdir(currCwd);
    });

    it("resolves a relative knockDir against the knock.json directory", async () => {
      fs.writeJsonSync(configPath, { knockDir: "./knock" });

      const config = await findAndReadProjectConfig();
      expect(config?.knockDir).to.equal(path.resolve(sandboxDir, "knock"));
    });

    it("keeps an absolute knockDir", async () => {
      const knockDir = path.resolve(sandboxDir, "elsewhere");
      fs.writeJsonSync(configPath, { knockDir });

      const config = await findAndReadProjectConfig();
      expect(config?.knockDir).to.equal(knockDir);
    });

    it("keeps an empty knockDir, so commands still report it", async () => {
      fs.writeJsonSync(configPath, { knockDir: "" });

      const config = await findAndReadProjectConfig();
      expect(config?.knockDir).to.equal("");
    });

    it("returns undefined when no knock.json exists", async () => {
      const config = await findAndReadProjectConfig();
      expect(config).to.equal(undefined);
    });
  });

  describe("getResourceKeyFilter", () => {
    it("keeps every key without a project config", () => {
      expect(getResourceKeyFilter(undefined, "workflow")("foo")).to.equal(true);
    });

    it("uses the lists for the given resource type only", () => {
      const config = { knockDir: "knock", workflows: { exclude: ["foo"] } };

      expect(getResourceKeyFilter(config, "workflow")("foo")).to.equal(false);
      expect(getResourceKeyFilter(config, "partial")("foo")).to.equal(true);
    });
  });
});
