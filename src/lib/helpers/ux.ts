import { Errors, ux } from "@oclif/core";
import enquirer from "enquirer";

import { isTestEnv } from "./const";

// Wrapped in an object so tests can stub it.
export const terminal = {
  isInteractive: (): boolean => Boolean(process.stdin.isTTY),
};

export class UnansweredPromptError extends Errors.CLIError {}

/*
 * Asks a question, and throws when nothing can answer it. Without a terminal,
 * enquirer waits on input that has ended, so node runs out of work and exits
 * with a success code before the command has done anything. Answers piped to
 * stdin still work.
 */
export const promptOrThrow = async <T extends Record<string, unknown>>(
  // What answers the question on the command line, e.g. `--name`.
  flag: string,
  question: Parameters<typeof enquirer.prompt>[0],
): Promise<T> => {
  let onBeforeExit: () => void;

  const unanswered = new Promise<never>((_resolve, reject) => {
    onBeforeExit = () =>
      reject(
        new UnansweredPromptError(
          `Could not get an answer to the prompt. Pass ${flag} to skip it.`,
        ),
      );
    process.once("beforeExit", onBeforeExit);
  });

  try {
    return await Promise.race([enquirer.prompt<T>(question), unanswered]);
  } finally {
    process.off("beforeExit", onBeforeExit!);
  }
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
    const { input } = await promptOrThrow<{ input: string }>("--force", {
      type: "confirm",
      name: "input",
      message,
    });
    return input;
  } catch (error) {
    if (error instanceof UnansweredPromptError) throw error;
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
