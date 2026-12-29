import { Command } from "@oclif/core";
import { memoize } from "lodash";

import BaseCommand from "./base-command";
import { readBranchFile } from "./helpers/branch";
import * as CustomFlags from "./helpers/flag";
import { AnyObj } from "./helpers/object.isomorphic";

// Only read environment and branch defaults when neither flag was specified by the user
const shouldReadBranchFile = (flags: AnyObj): boolean =>
  flags.environment === undefined && flags.branch === undefined;

// Memoize the .knockbranch file contents based on the current directory. oclif runs
// default functions for a flag even when the flag is unused, so memoizing avoids
// unnecessarily reading the .knockbranch file multiple times.
const readBranchFileOnce = memoize(readBranchFile, () => process.cwd());

type DefaultContext = { flags: AnyObj };

/*
 * A command that acts on a root environment or branch. It accepts two optional flags,
 * `environment` and `branch`. When neither is specified, but there is a `.knockbranch`
 * file on the local filesystem, `environment` and `branch` will be set using the contents
 * of the `.knockbranch` file.
 */
abstract class BranchScopedCommand<
  T extends typeof Command,
> extends BaseCommand<T> {
  static baseFlags = {
    ...BaseCommand.baseFlags,
    environment: {
      ...CustomFlags.environment,
      default: async ({ flags }: DefaultContext): Promise<string | undefined> =>
        shouldReadBranchFile(flags)
          ? (await readBranchFileOnce())?.environment
          : undefined,
    },
    branch: {
      ...CustomFlags.branch,
      default: async ({ flags }: DefaultContext): Promise<string | undefined> =>
        shouldReadBranchFile(flags)
          ? (await readBranchFileOnce())?.branch
          : undefined,
    },
  };
}

export default BranchScopedCommand;
