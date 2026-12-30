import * as path from "node:path";

import { Config, toStandardizedId } from "@oclif/core";
import { expect } from "chai";
import { fancy } from "fancy-test";

const root = path.resolve(__dirname, "../..");

/*
 * The chainable `test` of @oclif/test v3, which v4 dropped. It is a thin layer
 * over fancy-test, so we keep the parts that our tests use.
 */
export const test = fancy
  .register("loadConfig", () => ({
    async run(ctx: { config: Config }) {
      ctx.config = await Config.load(root);
    },
  }))
  .register("command", (args: string | string[]) => ({
    async run(ctx: { config?: Config; returned?: unknown }) {
      ctx.config ??= await Config.load(root);
      const [id, ...argv] = Array.isArray(args) ? args : [args];
      const cmdId = toStandardizedId(id, ctx.config);
      await ctx.config.runHook("init", { argv, id: cmdId });
      ctx.returned = await ctx.config.runCommand(cmdId, argv);
    },
  }))
  .register("exit", (code = 0) => ({
    run() {
      expect(process.exitCode).to.equal(code);
      throw new Error(`Expected exit code ${code}, but nothing exited`);
    },
    catch(ctx: { error: any }) {
      if (ctx.error.oclif?.exit === undefined) throw ctx.error;
      expect(ctx.error.oclif.exit).to.equal(code);
    },
  }))
  .env({ NODE_ENV: "test" });

export { expect } from "chai";
