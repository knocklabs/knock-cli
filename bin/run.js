#!/usr/bin/env node

// oclif v5 starts PowerShell twice per command to find the shell's name, unless
// SHELL is set. Use COMSPEC, as v3 did.
if (process.platform === 'win32') {
  process.env.SHELL ??= process.env.COMSPEC ?? 'cmd.exe';
}

// eslint-disable-next-line unicorn/prefer-top-level-await
(async () => {
  const oclif = await import('@oclif/core')
  await oclif.execute({development: false, dir: __dirname})
})()
