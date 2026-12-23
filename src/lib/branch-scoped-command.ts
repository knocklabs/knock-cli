import { Command } from "@oclif/core";

import BaseCommand from "./base-command";
import * as CustomFlags from "./helpers/flag";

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
      default: CustomFlags.environmentFromFile,
    },
    branch: {
      ...CustomFlags.branch,
      default: CustomFlags.branchFromFile,
    },
  };
}

export default BranchScopedCommand;
