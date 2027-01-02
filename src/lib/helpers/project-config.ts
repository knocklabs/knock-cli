import * as path from "node:path";

import findUp from "find-up";
import * as fs from "fs-extra";
import { z } from "zod";

import { ResourceType } from "../run-context/types";
import { DirContext, isDirectory } from "./fs";
import {
  buildResourceKeyFilter,
  FilterableResourceType,
  RESOURCE_FILTER_CONFIG_KEYS,
  resourceKeyFilterConfigSchema,
} from "./resource-key-filter";

/**
 * The name of the project configuration file.
 */
export const PROJECT_CONFIG_FILE_NAME = "knock.json";

/**
 * Schema for the project configuration file. Besides knockDir, each bulk
 * resource type can set `include` and `exclude` key lists under its directory
 * name (e.g. `"workflows": { "exclude": ["foo"] }`). The bulk `knock pull` /
 * `knock push` and each resource's `pull`, `push` and `validate` with `--all`
 * honor them. Commands that name a single resource key do not.
 */
const projectConfigSchema = z.object({
  knockDir: z.string(),
  audiences: resourceKeyFilterConfigSchema.optional(),
  partials: resourceKeyFilterConfigSchema.optional(),
  layouts: resourceKeyFilterConfigSchema.optional(),
  "reusable-requests": resourceKeyFilterConfigSchema.optional(),
  goals: resourceKeyFilterConfigSchema.optional(),
  workflows: resourceKeyFilterConfigSchema.optional(),
  "message-types": resourceKeyFilterConfigSchema.optional(),
  guides: resourceKeyFilterConfigSchema.optional(),
});

export type ProjectConfig = z.infer<typeof projectConfigSchema>;

/**
 * Finds the knock.json file by walking up the directory tree from the current
 * working directory.
 *
 * @returns the path to the knock.json file, or undefined if not found
 */
export const findProjectConfig = async (): Promise<string | undefined> => {
  const configPath = await findUp(PROJECT_CONFIG_FILE_NAME);
  return configPath;
};

/**
 * Reads and parses the knock.json file.
 *
 * @param configPath - the path to the knock.json file
 * @returns the parsed project configuration
 * @throws if the file cannot be read or parsed
 */
export const readProjectConfig = async (
  configPath: string,
): Promise<ProjectConfig> => {
  const rawConfig = await fs.readJSON(configPath);
  const result = projectConfigSchema.safeParse(rawConfig);

  if (!result.success) {
    throw new Error(
      `Invalid ${PROJECT_CONFIG_FILE_NAME} at ${configPath}:\n${z.prettifyError(
        result.error,
      )}`,
    );
  }

  return result.data;
};

/*
 * Returns the key predicate from the include and exclude lists in knock.json
 * for the given resource type. It keeps every key when none are set.
 */
export const getResourceKeyFilter = (
  projectConfig: ProjectConfig | undefined,
  resourceType: FilterableResourceType,
): ((key: string) => boolean) =>
  buildResourceKeyFilter(
    projectConfig?.[RESOURCE_FILTER_CONFIG_KEYS[resourceType]],
  );

/**
 * Resolves the knock directory path, with the following precedence:
 * 1. If knockDirFlag is provided, use it (flag takes precedence)
 * 2. Otherwise, if projectConfig is provided, use its knockDir
 * 3. Otherwise, return undefined
 *
 * @param knockDirFlag - the --knock-dir flag value, if provided
 * @param projectConfig - the project configuration, if available
 * @returns the knock directory path, or undefined if neither is available
 */
export const resolveKnockDir = async (
  knockDirFlag: DirContext | undefined,
  projectConfig: ProjectConfig | undefined,
): Promise<DirContext | undefined> => {
  if (knockDirFlag) {
    return knockDirFlag;
  }

  if (!projectConfig) {
    return undefined;
  }

  // Project configuration exists, must is invalid. So we error out.
  if (["", undefined, null].includes(projectConfig.knockDir)) {
    throw new Error(
      "No knock directory specified in the project configuration",
    );
  }

  const abspath = path.isAbsolute(projectConfig.knockDir)
    ? projectConfig.knockDir
    : path.resolve(process.cwd(), projectConfig.knockDir);

  const exists = await fs.pathExists(abspath);

  if (!exists || !(await isDirectory(abspath))) {
    throw new Error(
      `${projectConfig.knockDir} does not exist or is not a directory`,
    );
  }

  return { abspath, exists };
};

/**
 * Finds and reads the knock.json configuration file, with a relative knockDir
 * resolved against the directory that holds the file, not the cwd.
 * Returns undefined if the file is not found.
 *
 * @returns the project configuration, or undefined if not found
 */
export const findAndReadProjectConfig = async (): Promise<
  ProjectConfig | undefined
> => {
  const configPath = await findProjectConfig();

  if (!configPath) {
    return undefined;
  }

  const projectConfig = await readProjectConfig(configPath);

  // Left empty for resolveKnockDir to report.
  if (!projectConfig.knockDir) return projectConfig;

  return {
    ...projectConfig,
    knockDir: path.resolve(path.dirname(configPath), projectConfig.knockDir),
  };
};

/**
 * Resource subdirectory names as they appear in the knock directory.
 */

// Tags and preference categories are project-level catalogs, kept in one file
// rather than a directory per resource, so they have no run context type.
type ValidResourceType =
  | Exclude<ResourceType, "reusable_step">
  | "tag"
  | "preference_category";

export const ResourceDirectoriesByType: Record<ValidResourceType, string> = {
  audience: "audiences",
  workflow: "workflows",
  guide: "guides",
  partial: "partials",
  email_layout: "layouts",
  message_type: "message-types",
  reusable_request: "reusable-requests",
  translation: "translations",
  goal: "goals",
  tag: "config",
  preference_category: "config",
  warehouse_sync: "warehouse-syncs",
  broadcast: "broadcasts",
} as const;

/**
 * Resolves the full path to a resource directory within the knock directory.
 *
 * @param projectConfig - the project configuration, if available
 * @param resourceType - the type of resource
 * @param basePath - optional base path to resolve relative knockDir against (defaults to cwd)
 * @returns the absolute path to the resource directory
 */
export const resolveResourceDir = async (
  projectConfig: ProjectConfig | undefined,
  resourceType: ValidResourceType,
  basePath: string = process.cwd(),
): Promise<DirContext> => {
  if (!projectConfig) {
    return {
      abspath: basePath,
      exists: true,
    };
  }

  const absoluteKnockDir = path.isAbsolute(projectConfig.knockDir)
    ? projectConfig.knockDir
    : path.resolve(basePath, projectConfig.knockDir);

  const resourceDir = ResourceDirectoriesByType[resourceType];

  const absResourceDirPath = path.resolve(absoluteKnockDir, resourceDir);
  const exists = await fs.pathExists(absResourceDirPath);

  if (exists && !(await isDirectory(absResourceDirPath))) {
    throw new Error(`${absResourceDirPath} is not a directory`);
  }

  return {
    abspath: absResourceDirPath,
    exists,
  };
};
