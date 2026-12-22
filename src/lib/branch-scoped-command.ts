import { Command } from "@oclif/core";

import BaseCommand from "./base-command";
import * as CustomFlags from "./helpers/flag";

/*
 * A command that acts on a root environment or branch. It accepts two optional flags,
 * `environment` and `branch`. When `branch` is not specified, but there is a
 * `.knockbranch` file on the local filesystem, `branch` will be set to the branch slug
 * read from the `.knockbranch` file.
 */
abstract class BranchScopedCommand<
  T extends typeof Command,
> extends BaseCommand<T> {
  static baseFlags = {
    ...BaseCommand.baseFlags,
    environment: CustomFlags.environment,
    branch: CustomFlags.branch,
  };
}

export default BranchScopedCommand;
