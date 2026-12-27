#!/usr/bin/env node
"use strict";

// ESLint 7 loads v8-compile-cache, which cannot compile the ESM build that
// minimatch 11.0.26 exposes through the module-sync export condition.
const cli = require("eslint/lib/cli");

cli
  .execute(process.argv)
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 2;
  });
