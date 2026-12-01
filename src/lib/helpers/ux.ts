import { ux } from "@oclif/core";
import enquirer from "enquirer";

import { isTestEnv } from "./const";

// Wrapped in an object so tests can stub it.
export const terminal = {
  isInteractive: (): boolean => Boolean(process.stdin.isTTY),
};

type PromptToConfirmOpts = {
  // Throw a clear error when there is no interactive terminal to prompt in,
  // e.g. in CI. Without one, enquirer reads EOF and answers with the default,
  // so destructive commands would look cancelled when nobody was asked.
  requireInteractive?: boolean;
};

export const promptToConfirm = async (
  message: string,
  opts: PromptToConfirmOpts = {},
): Promise<string | undefined> => {
  if (opts.requireInteractive && !terminal.isInteractive()) {
    throw new Error(
      "Could not show the confirmation prompt because this is not an interactive terminal. Pass --force to skip it.",
    );
  }

  try {
    const { input } = await enquirer.prompt<{ input: string }>({
      type: "confirm",
      name: "input",
      message,
    });
    return input;
  } catch (error) {
    console.log(error);
  }
};

export const spinner = {
  start(action: string): void {
    if (!isTestEnv) ux.action.start(action);
  },
  stop(message?: string): void {
    ux.action.stop(message);
  },
};
