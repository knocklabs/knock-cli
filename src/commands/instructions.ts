import { AGENT_INSTRUCTIONS } from "@/lib/agent-instructions";
import BaseCommand from "@/lib/base-command";

export default class Instructions extends BaseCommand<typeof Instructions> {
  static summary = "Print instructions for coding agents that use this CLI.";

  static description =
    "Covers authentication, project setup, and how to change and publish resources without prompts. The instructions match the installed version.";

  static enableJsonFlag = true;

  protected requiresAuth = false;

  protected refreshesSession = false;

  public async run(): Promise<{ instructions: string }> {
    this.log(AGENT_INSTRUCTIONS);

    return { instructions: AGENT_INSTRUCTIONS };
  }
}
