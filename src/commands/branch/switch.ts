import * as path from "node:path";

import type { Branch } from "@knocklabs/mgmt/resources/branches";
import { Flags } from "@oclif/core";
import findUp from "find-up";
import * as fs from "fs-extra";

import BaseCommand from "@/lib/base-command";
import { CustomArgs } from "@/lib/helpers/arg";
import {
  appendBranchFileToGitIgnore,
  BRANCH_FILE_NAME,
  findProjectRoot,
  writeBranchFile,
} from "@/lib/helpers/branch";
import { ApiError } from "@/lib/helpers/error";
import * as CustomFlags from "@/lib/helpers/flag";
import { isFileIgnoredByGit } from "@/lib/helpers/git";
import { prune } from "@/lib/helpers/object.isomorphic";
import { withSpinnerV2 } from "@/lib/helpers/request";
import { promptToConfirm } from "@/lib/helpers/ux";

export default class BranchSwitch extends BaseCommand<typeof BranchSwitch> {
  static summary =
    "Switches to an existing branch off of an environment with the given slug.";

  static description =
    "Later commands act on this branch, unless you pass them --environment or --branch.";

  static flags = {
    environment: {
      ...CustomFlags.environment,
      summary:
        "The environment the branch was created from. When omitted, the account's default environment is used.",
      default: undefined,
    },
    create: Flags.boolean({
      summary: "Create the branch if it doesn't yet exist.",
    }),
    force: Flags.boolean({
      summary: "Remove the confirmation prompt.",
    }),
  };

  static args = {
    slug: CustomArgs.slug({
      required: true,
      description: "The slug of the branch to switch to",
    }),
  };

  async run(): Promise<void> {
    const { args } = this.props;

    const currDir = process.cwd();
    let branchFilePath = await findUp(BRANCH_FILE_NAME, { cwd: currDir });

    if (!branchFilePath) {
      const projectRoot = await findProjectRoot();

      branchFilePath = await this.promptToCreateBranchFile(projectRoot);

      // User declined to create the branch file
      if (!branchFilePath) return;

      const isBranchFileIgnoredByGit = await isFileIgnoredByGit(
        projectRoot,
        branchFilePath,
      );

      if (!isBranchFileIgnoredByGit) {
        await this.promptToUpdateGitIgnoreFile(projectRoot);
      }
    }

    await this.switchToBranch(branchFilePath, args.slug);
  }

  private async promptToCreateBranchFile(
    projectRoot: string,
  ): Promise<string | undefined> {
    const { flags } = this.props;

    const prompt = `Create \`${BRANCH_FILE_NAME}\` at ${projectRoot}?`;
    const input = flags.force || (await promptToConfirm(prompt));
    if (!input) return undefined;

    return path.resolve(projectRoot, BRANCH_FILE_NAME);
  }

  private async promptToUpdateGitIgnoreFile(
    projectRoot: string,
  ): Promise<void> {
    const { flags } = this.props;

    const gitIgnoreFilePath = path.resolve(projectRoot, ".gitignore");
    const gitIgnoreFileExists = await fs.exists(gitIgnoreFilePath);

    const prompt = gitIgnoreFileExists
      ? `Update \`${gitIgnoreFilePath}\` to ignore \`${BRANCH_FILE_NAME}\`?`
      : `Create \`${gitIgnoreFilePath}\` to ignore \`${BRANCH_FILE_NAME}\`?`;

    const input = flags.force || (await promptToConfirm(prompt));
    if (!input) return;

    await appendBranchFileToGitIgnore(gitIgnoreFilePath, gitIgnoreFileExists);
  }

  private async switchToBranch(
    branchFilePath: string,
    slug: string,
  ): Promise<void> {
    const { environment } = this.props.flags;
    const parent = environment ? ` (${environment})` : "";

    this.log(`‣ Switching to branch \`${slug}\`${parent}`);

    const branch = await this.resolveBranch(slug);

    await writeBranchFile(branchFilePath, {
      branch: branch.slug,
      environment,
    });

    this.log(`‣ Successfully switched to branch \`${branch.slug}\`${parent}`);
  }

  private async resolveBranch(slug: string): Promise<Branch> {
    const { flags } = this.props;

    try {
      return await this.fetchBranch(slug);
    } catch (error) {
      // Create the branch when --create flag is provided and the branch is not found
      if (
        flags.create &&
        error instanceof ApiError &&
        error.status === 404 &&
        error.code === "branch_not_found"
      ) {
        return this.createBranch(slug);
      }

      throw error;
    }
  }

  private async fetchBranch(slug: string): Promise<Branch> {
    return withSpinnerV2(
      () =>
        this.apiV1.mgmtClient.branches.retrieve(
          slug,
          prune({ environment: this.props.flags.environment }),
        ),
      { action: "‣ Fetching branch" },
    );
  }

  private async createBranch(slug: string): Promise<Branch> {
    return withSpinnerV2(
      () =>
        this.apiV1.mgmtClient.branches.create(
          slug,
          prune({ environment: this.props.flags.environment }),
        ),
      { action: "‣ Creating branch" },
    );
  }
}
