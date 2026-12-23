import * as path from "node:path";

import { ux } from "@oclif/core";
import * as fs from "fs-extra";

import { DirContext } from "@/lib/helpers/fs";
import { ProjectConfig, resolveKnockDir } from "@/lib/helpers/project-config";
import { CONFIG_SUBDIR } from "@/lib/resources";

import { VariableEntry, VariablesFile } from "./types";

export const VARIABLES_FILENAME = "variables.json";

export type VariablesFileContext = {
  abspath: string;
  exists: boolean;
};

export const resolveVariablesFile = async (
  projectConfig: ProjectConfig | undefined,
  knockDirFlag: DirContext | undefined,
  cwd: string,
): Promise<VariablesFileContext> => {
  const knockDir = await resolveKnockDir(knockDirFlag, projectConfig);
  if (!knockDir) {
    const abspath = path.resolve(cwd, VARIABLES_FILENAME);
    return { abspath, exists: await fs.pathExists(abspath) };
  }

  // variables.json lives in the knock directory's config directory, with tags
  // and preference categories. Older CLI versions wrote it at the root of the
  // knock directory: keep using that file until it's moved.
  const abspath = path.join(
    knockDir.abspath,
    CONFIG_SUBDIR,
    VARIABLES_FILENAME,
  );
  const legacyPath = path.join(knockDir.abspath, VARIABLES_FILENAME);
  if (!(await fs.pathExists(abspath)) && (await fs.pathExists(legacyPath))) {
    ux.warn(
      `Using ${legacyPath}. Move it to ${abspath}, where knock variable commands now keep it.`,
    );
    return { abspath: legacyPath, exists: true };
  }

  return { abspath, exists: await fs.pathExists(abspath) };
};

export const readVariablesFile = async (
  abspath: string,
): Promise<VariablesFile> => {
  let raw: string;
  try {
    raw = await fs.readFile(abspath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error(`No variables file at ${abspath}.`);
    }

    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`${abspath} is not valid JSON.`);
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(`${abspath} must be a JSON object keyed by variable name.`);
  }

  return parsed as VariablesFile;
};

export const writeVariablesFile = async (
  abspath: string,
  file: VariablesFile,
): Promise<void> => {
  await fs.outputFile(abspath, `${JSON.stringify(file, null, 2)}\n`);
};

export const upsertEntry = (
  file: VariablesFile,
  key: string,
  entry: VariableEntry,
): VariablesFile => ({
  ...file,
  [key]: entry,
});

export const removeEntry = (
  file: VariablesFile,
  key: string,
): { file: VariablesFile; removed: boolean } => {
  if (!(key in file)) return { file, removed: false };
  const next = { ...file };
  delete next[key];
  return { file: next, removed: true };
};
