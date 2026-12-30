import * as path from "node:path";

import * as fs from "fs-extra";

import BaseCommand from "@/lib/base-command";
import * as CustomFlags from "@/lib/helpers/flag";
import { PROJECT_CONFIG_FILE_NAME } from "@/lib/helpers/project-config";
import { promptOrThrow } from "@/lib/helpers/ux";

export default class Init extends BaseCommand<typeof Init> {
  protected requiresAuth = false;

  static summary =
    "Initialize a new Knock project with a knock.json configuration file.";

  static description =
    "Creates a knock.json configuration file in the current directory " +
    "to store project-level settings like the knock resources directory.";

  static flags = {
    "knock-dir": CustomFlags.nonEmptyStr({
      summary:
        "The directory to store your Knock resources in. Skips the prompt.",
    }),
  };

  public async run(): Promise<void> {
    const configPath = path.resolve(process.cwd(), PROJECT_CONFIG_FILE_NAME);

    // 1. Check if knock.json already exists
    const configExists = await fs.pathExists(configPath);
    if (configExists) {
      this.error(
        `A ${PROJECT_CONFIG_FILE_NAME} file already exists in this directory. Aborting.`,
      );
    }

    // 2. Use the given knock directory location, or prompt for one
    const knockDir =
      this.props.flags["knock-dir"] ?? (await this.promptForKnockDir());

    // 3. Create the knock directory and resource subdirectories
    const knockDirPath = path.resolve(process.cwd(), knockDir);
    await fs.ensureDir(knockDirPath);

    // 4. Write the knock.json configuration file
    await fs.outputJson(
      configPath,
      {
        $schema: "https://schemas.knock.app/cli/knock.json",
        knockDir,
      },
      { spaces: 2 },
    );

    this.log(`‣ Successfully initialized Knock project at ${process.cwd()}`);
    this.log(`‣ Resources directory: ${knockDir}`);
  }

  private async promptForKnockDir(): Promise<string> {
    const { knockDir } = await promptOrThrow<{ knockDir: string }>(
      "--knock-dir",
      {
        type: "input",
        name: "knockDir",
        message: "Where do you want to store your Knock resources?",
        initial: ".knock",
      },
    );

    return knockDir;
  }
}
