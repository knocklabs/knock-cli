import { Command } from "@oclif/core";
import { memoize } from "lodash";

import BaseCommand from "./base-command";
import { readBranchFile } from "./helpers/branch";
import * as CustomFlags from "./helpers/flag";
import { AnyObj } from "./helpers/object.isomorphic";

// BranchScopedCommand gives both flags a default that reads the branch file, and
// oclif runs both for every such command. Memoizing avoids reading the file
// multiple times. Which file is found depends on the current directory, so
// that is the key.
const readBranchFileOnce = memoize(readBranchFile, () => process.cwd());

/*
 * The rule for when .knockbranch applies: only when the user typed neither
 * --environment nor --branch. The stored branch and environment are a pair, so
 * a typed flag is never combined with a stored one.
 *
 * Takes the flags oclif passes to a `default` function, which hold only the
 * flags the user set, and not those that came from a default.
 */
export const shouldReadBranchFile = (flags: AnyObj): boolean =>
  flags.environment === undefined && flags.branch === undefined;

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
