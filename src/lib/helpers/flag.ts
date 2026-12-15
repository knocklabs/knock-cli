import * as path from "node:path";

import { Flags } from "@oclif/core";
import * as fs from "fs-extra";
import { memoize } from "lodash";

import { DirContext } from "@/lib/helpers/fs";

import { readBranchFile } from "./branch";
import { tryJsonParse } from "./json";
import { AnyObj } from "./object.isomorphic";
import { slugify } from "./string";

/*
 * Takes a flag input of 'true' or 'false' as a string, then cast to a boolean
 * value when parsing.
 *
 * Note, this differs from oclif's built-in Flags.boolean() which is a flag that
 * takes no value (and is reversed with a `--no-*` variant).
 */
export const booleanStr = Flags.custom<boolean>({
  options: ["true", "false"],
  parse: async (input: string) => input === "true",
});

/*
 * Takes a relative or absolute path as an input, then parses it into an
 * absolute path. Checks if the path exists or not, and validates that it is
 * a file, if exists.
 */
export const filePath = Flags.custom<DirContext>({
  parse: async (input: string) => {
    const abspath = path.isAbsolute(input)
      ? input
      : path.resolve(process.cwd(), input);

    const exists = await fs.pathExists(abspath);
    if (exists && !(await fs.lstat(abspath)).isFile()) {
      throw new Error(`${input} exists but is not a file`);
    }

    return { abspath, exists };
  },
});

/*
 * Takes a relative or absolute path as an input, then parses it into an
 * absolute path. Checks if the path exists or not, and validates that it is
 * a directory, if exists.
 */
export const dirPath = Flags.custom<DirContext>({
  parse: async (input: string) => {
    const abspath = path.isAbsolute(input)
      ? input
      : path.resolve(process.cwd(), input);

    const exists = await fs.pathExists(abspath);
    if (exists && !(await fs.lstat(abspath)).isDirectory()) {
      throw new Error(`${input} exists but is not a directory`);
    }

    return { abspath, exists };
  },
});

/*
 * Takes a flag input that's supposed to be a JSON string and validates it.
 */
export const jsonStr = Flags.custom<AnyObj>({
  parse: async (input: string) => {
    try {
      const data = JSON.parse(input);
      return data;
    } catch {
      throw new Error(`${input} is not a valid JSON string.`);
    }
  },
});

// Checks the 8-4-4-4-12 hex shape only, so any UUID version (including the v7
// ids Knock returns) passes. The API rejects ids that don't match a step.
const UUID_PATTERN = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

/*
 * Takes a flag input that's supposed to be a UUID and validates its format.
 */
export const uuidStr = Flags.custom<string>({
  parse: async (input: string) => {
    if (!UUID_PATTERN.test(input)) {
      throw new Error(`${input} is not a valid UUID.`);
    }

    return input;
  },
});

/*
 * Takes a flag input that must be a non-blank string, and rejects an empty
 * value (for example from an unset shell variable) instead of sending it.
 */
export const nonEmptyStr = Flags.custom<string>({
  parse: async (input: string) => {
    if (input.trim() === "") {
      throw new Error("Value must not be empty.");
    }

    return input;
  },
});

/*
 * Like `tryJsonParse`, but a bare number or boolean (such as a numeric user id)
 * stays the string given, so `12` is sent as "12", not 12.
 */
const tryJsonParseId = (input: string) => {
  const data = tryJsonParse(input);
  return typeof data === "number" || typeof data === "boolean"
    ? input.trim()
    : data;
};

/*
 * Takes a flag input that can be a valid json or an arbitrary string,
 * tries parsing it before returning it.
 */
export const maybeJsonStr = Flags.custom<AnyObj | string>({
  parse: async (input: string) => {
    return tryJsonParseId(input);
  },
});

/*
 * Takes a flag input that can be a valid json or an arbitrary comma separate-able string,
 * tries parsing the string then always returns the result as a list.
 */
export const maybeJsonStrAsList = Flags.custom<AnyObj[] | string[]>({
  parse: async (input: string) => {
    const data = tryJsonParseId(input);
    if (typeof data === "string") return data.split(",");
    if (Array.isArray(data)) return data;
    return [data];
  },
});

const slug = Flags.custom<string>({
  parse: async (str) => {
    const slugifiedInput = slugify(str);

    if (!slugifiedInput) {
      throw new Error("Invalid slug provided");
    }

    return slugifiedInput;
  },
});

// Both flag defaults below need the branch file, and oclif runs them for every
// command that has the flags. Memoizing avoids reading the file multiple times.
// Which file is found depends on the current directory, so that is the key.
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

export const branchFromFile = async ({
  flags,
}: DefaultContext): Promise<string | undefined> =>
  shouldReadBranchFile(flags)
    ? (await readBranchFileOnce())?.branch
    : undefined;

export const environmentFromFile = async ({
  flags,
}: DefaultContext): Promise<string | undefined> =>
  shouldReadBranchFile(flags)
    ? (await readBranchFileOnce())?.environment
    : undefined;

export const branch = slug({
  summary: "The slug of the branch to use.",
  default: branchFromFile,
});

/*
 * Only for commands that also have the `branch` flag above. A command without
 * one must opt out of the .knockbranch default, or it would act on the parent
 * environment of a branch it knows nothing about:
 *
 *   environment: { ...CustomFlags.environment, default: undefined }
 */
export const environment = Flags.string({
  summary:
    "The environment to use. When omitted, the account's default environment is used.",
  default: environmentFromFile,
});

export const force = Flags.boolean({
  summary:
    "Force pushes the resource or resources to Knock, overwriting whatever is currently stored. " +
    "If you're using this on a non-development environment, you should also ensure you `commit` the changes.",
});

export const allowEmpty = Flags.boolean({
  summary:
    "Create an empty commit for an already-published resource (analogous to git commit --allow-empty). " +
    "Requires --resource-type and --resource-id.",
});

export const allowEmptyOnPush = Flags.boolean({
  summary:
    "Create an empty commit for an already-published resource (analogous to git commit --allow-empty).",
  dependsOn: ["commit"],
});
