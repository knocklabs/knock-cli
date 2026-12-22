import { Command } from "@oclif/core";

import BaseCommand from "./base-command";
import * as CustomFlags from "./helpers/flag";

/*
 * A command that acts on one environment or branch. It takes --environment and
 * --branch, and --branch defaults to the branch stored in .knockbranch by
 * `knock branch switch`.
 *
 * Subclasses must not declare `branch` in their own flags: a command's flags
 * replace base flags of the same name, which would drop its default. To change
 * the flag, spread the base flag so its default stays:
 *
 *   branch: { ...BranchScopedCommand.baseFlags.branch, summary: "..." }
 */
abstract class BranchScopedCommand<
  T extends typeof Command,
> extends BaseCommand<T> {
  static baseFlags = {
    ...BaseCommand.baseFlags,
    environment: CustomFlags.environment,
    branch: {
      ...CustomFlags.branch,
      default: CustomFlags.branchFromFile,
    },
  };
}

export default BranchScopedCommand;
