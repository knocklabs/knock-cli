#!/usr/bin/env node_modules/.bin/ts-node

// oclif v5 starts PowerShell twice per command to find the shell's name, unless
// SHELL is set. Use COMSPEC, as v3 did.
if (process.platform === "win32") {
  process.env.SHELL ??= process.env.COMSPEC ?? "cmd.exe";
}

// eslint-disable-next-line node/shebang, unicorn/prefer-top-level-await
(async () => {
  const oclif = await import("@oclif/core");
  await oclif.execute({ development: true, dir: __dirname });
})();
