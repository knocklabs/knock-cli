const path = require("path");
process.env.TS_NODE_PROJECT = path.resolve("test/tsconfig.json");
process.env.NODE_ENV = "test";
process.env.TZ = "UTC";

// Same as in bin/run.js: keeps oclif from starting PowerShell on every command.
if (process.platform === "win32") {
  process.env.SHELL ??= process.env.COMSPEC ?? "cmd.exe";
}

global.oclif = global.oclif || {};
global.oclif.columns = 80;
