import { Help, ux } from "@oclif/core";

const BRAND_COLOR = "#FF573A";

const WORDMARK = `
██╗  ██╗███╗   ██╗ ██████╗  ██████╗██╗  ██╗
██║ ██╔╝████╗  ██║██╔═══██╗██╔════╝██║ ██╔╝
█████╔╝ ██╔██╗ ██║██║   ██║██║     █████╔╝ 
██╔═██╗ ██║╚██╗██║██║   ██║██║     ██╔═██╗ 
██║  ██╗██║ ╚████║╚██████╔╝╚██████╗██║  ██╗
╚═╝  ╚═╝╚═╝  ╚═══╝ ╚═════╝  ╚═════╝╚═╝  ╚═╝
`.trim();

type Entry = [cmd: string, summary: string];

const GET_STARTED: Entry[] = [
  ["knock login", "Log in with a Knock user account"],
  ["knock signup", "Sign up for a temporary Knock account"],
  ["knock init", "Initialize a new Knock project (knock.json)"],
];

const FOR_AGENTS: Entry[] = [
  ["knock instructions", "Print how to use this CLI. Read this first"],
  ["knock signup --force", "Make a temporary account, without a browser"],
  ["--force", "Skip confirmations. Can overwrite work, such as on push"],
  ["--json", "Print JSON, on commands that support it"],
  ["KNOCK_SERVICE_TOKEN", "Set this to authenticate with a service token"],
];

const COMMON: Entry[] = [
  ["knock workflow pull", "Pull workflows into a local file system"],
  ["knock workflow push", "Push workflows from a local file system to Knock"],
  ["knock push", "Push all resources from a local file system to Knock"],
  ["knock commit promote", "Promote commits to the subsequent environment"],
  ["knock <command> --help", "Get help for a command"],
];

function brand(text: string): string {
  return ux.colorize(BRAND_COLOR, text);
}

export default class KnockHelp extends Help {
  protected async showRootHelp(): Promise<void> {
    this.log("");
    this.log(brand(WORDMARK));
    this.log("");
    this.log(`» Knock CLI\n`);
    this.logSection("Get started:", GET_STARTED);
    this.logSection("For agents:", FOR_AGENTS);
    this.logSection("Common commands:", COMMON);
    this.logSection("All commands:", this.allCommands());
  }

  /*
   * Every command, with the commands under a topic named on the topic's line,
   * so that one `knock --help` is enough to find any of them.
   */
  private allCommands(): Entry[] {
    const entries = new Map<string, string>();
    const subcommands = new Map<string, string[]>();

    for (const { id, summary, description } of this.sortedVisibleCommands()) {
      const [topic, ...rest] = id.split(":");

      if (rest.length === 0) {
        entries.set(topic, this.render(summary ?? description ?? ""));
      } else {
        const names = subcommands.get(topic) ?? [];
        subcommands.set(topic, [...names, rest.join(" ")]);
      }
    }

    for (const [topic, names] of subcommands) {
      const list = names.join(", ");
      const summary = entries.get(topic);
      entries.set(topic, summary ? `${summary} Also: ${list}` : list);
    }

    return [...entries]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, summary]) => [`knock ${name}`, summary]);
  }

  // Leaves out aliases, hidden commands and the `knock knock` joke.
  private sortedVisibleCommands() {
    return this.config.commands
      .filter(({ id, hidden }) => !hidden && id !== "knock")
      .sort((a, b) => a.id.localeCompare(b.id));
  }

  private logSection(title: string, entries: Entry[]): void {
    const pad = Math.max(...entries.map(([c]) => c.length));
    this.log(title);
    this.log("");

    for (const [cmd, summary] of entries) {
      this.log(`  ${brand(cmd.padEnd(pad))}  ${summary}`);
    }

    this.log("");
  }
}
