import path from "node:path";

import * as fs from "fs-extra";
import { uniqueId } from "lodash";

import { sandboxDir } from "@/lib/helpers/const";
import { DirContext } from "@/lib/helpers/fs";
import { DOUBLE_SPACES } from "@/lib/helpers/json";
import { WithAnnotation, WriteIndexDirOpts } from "@/lib/marshal/shared/types";
import { EmailLayoutDirContext } from "@/lib/run-context";

import { isEmailLayoutDir } from "./helpers";
import {
  buildEmailLayoutDirBundle,
  EmailLayoutDirBundle,
  LAYOUT_JSON,
} from "./processor.isomorphic";
import { readEmailLayoutDir } from "./reader";
import { EmailLayoutData } from "./types";

const EMAIL_LAYOUT_SCHEMA = "https://schemas.knock.app/cli/email-layout.json";

type WriteOpts = {
  withSchema?: boolean;
};

/*
 * Builds an email layout dir bundle, which consist of the email layout JSON +
 * the extractable files.  Then writes them into a layout directory on a local
 * file system.
 */
export const writeEmailLayoutDirFromData = async (
  emailLayoutDirCtx: EmailLayoutDirContext,
  remoteEmailLayout: EmailLayoutData<WithAnnotation>,
  options?: WriteOpts,
): Promise<void> => {
  const { withSchema = false } = options || {};

  // If the layout directory exists on the file system (i.e. previously
  // pulled before), then read the layout file to use as a reference.
  const [localEmailLayout] = emailLayoutDirCtx.exists
    ? await readEmailLayoutDir(emailLayoutDirCtx, { withExtractedFiles: true })
    : [];

  const bundle = buildEmailLayoutDirBundle(
    remoteEmailLayout,
    localEmailLayout,
    withSchema ? EMAIL_LAYOUT_SCHEMA : undefined,
  );

  return writeEmailLayoutDirFromBundle(emailLayoutDirCtx, bundle);
};

/*
 * A lower level write function that takes a constructed email layout dir bundle
 * and writes it into a layout directory on a local file system.
 *
 * It does not make any assumptions about how the email layout directory bundle was
 * built; for example, it can be from parsing the layout data fetched from
 * the Knock API, or built manually for scaffolding purposes.
 */
const writeEmailLayoutDirFromBundle = async (
  emailLayoutDirCtx: EmailLayoutDirContext,
  emailLayoutDirBundle: EmailLayoutDirBundle,
): Promise<void> => {
  const backupDirPath = path.resolve(sandboxDir, uniqueId("backup"));
  let backedUp = false;

  try {
    if (emailLayoutDirCtx.exists) {
      await fs.copy(emailLayoutDirCtx.abspath, backupDirPath);
      backedUp = true;
      await fs.emptyDir(emailLayoutDirCtx.abspath);
    }

    const promises = Object.entries(emailLayoutDirBundle).map(
      ([relpath, fileContent]) => {
        const filePath = path.resolve(emailLayoutDirCtx.abspath, relpath);

        return relpath === LAYOUT_JSON
          ? fs.outputJson(filePath, fileContent, { spaces: DOUBLE_SPACES })
          : fs.outputFile(filePath, (fileContent as string) ?? "");
      },
    );
    await Promise.all(promises);
  } catch (error) {
    // In case of any error, wipe the target directory that is likely in a bad
    // state then restore the backup, but only if the backup completed.
    if (emailLayoutDirCtx.exists && backedUp) {
      await fs.emptyDir(emailLayoutDirCtx.abspath);
      await fs.copy(backupDirPath, emailLayoutDirCtx.abspath);
    } else if (!emailLayoutDirCtx.exists) {
      await fs.remove(emailLayoutDirCtx.abspath);
    }

    throw error;
  } finally {
    // Always clean up the backup directory in the temp sandbox.
    await fs.remove(backupDirPath);
  }
};

/*
 * This bulk write function takes the fetched email layouts data KNOCK API and
 * writes them into a layouts "index" directory.
 */
export const writeEmailLayoutIndexDir = async (
  indexDirCtx: DirContext,
  remoteEmailLayouts: EmailLayoutData<WithAnnotation>[],
  options?: WriteOpts & WriteIndexDirOpts,
): Promise<void> => {
  const backupDirPath = path.resolve(sandboxDir, uniqueId("backup"));
  let backedUp = false;

  try {
    if (indexDirCtx.exists) {
      await fs.copy(indexDirCtx.abspath, backupDirPath);
      backedUp = true;
      await pruneLayoutsIndexDir(
        indexDirCtx,
        remoteEmailLayouts,
        options?.preserveLocal,
      );
    }

    const writeEmailLayoutDirPromises = remoteEmailLayouts.map(
      async (remoteEmailLayout) => {
        const emailLayoutDirPath = path.resolve(
          indexDirCtx.abspath,
          remoteEmailLayout.key,
        );

        const emailLayoutDirCtx: EmailLayoutDirContext = {
          type: "email_layout",
          key: remoteEmailLayout.key,
          abspath: emailLayoutDirPath,
          exists: indexDirCtx.exists
            ? await isEmailLayoutDir(emailLayoutDirPath)
            : false,
        };

        return writeEmailLayoutDirFromData(
          emailLayoutDirCtx,
          remoteEmailLayout,
          options,
        );
      },
    );

    await Promise.all(writeEmailLayoutDirPromises);
  } catch (error) {
    if (indexDirCtx.exists && backedUp) {
      await fs.emptyDir(indexDirCtx.abspath);
      await fs.copy(backupDirPath, indexDirCtx.abspath);
    } else if (!indexDirCtx.exists) {
      await fs.remove(indexDirCtx.abspath);
    }

    throw error;
  } finally {
    // Always clean up the backup directory in the temp sandbox.
    await fs.remove(backupDirPath);
  }
};

/*
 * Prunes the index directory by removing any files, or directories that aren't
 * layout dirs found in fetched layouts. We want to preserve any layout
 * dirs that are going to be updated with remote layouts, so extracted links
 * can be respected.
 */
const pruneLayoutsIndexDir = async (
  indexDirCtx: DirContext,
  remoteEmailLayouts: EmailLayoutData<WithAnnotation>[],
  preserveLocal?: (dirName: string) => boolean,
): Promise<void> => {
  const emailLayoutsByKey = Object.fromEntries(
    remoteEmailLayouts.map((e) => [e.key.toLowerCase(), e]),
  );

  const dirents = await fs.readdir(indexDirCtx.abspath, {
    withFileTypes: true,
  });
  const promises = dirents.map(async (dirent) => {
    const direntName = dirent.name.toLowerCase();
    const direntPath = path.resolve(indexDirCtx.abspath, direntName);

    if (
      (await isEmailLayoutDir(direntPath)) &&
      (emailLayoutsByKey[direntName] || preserveLocal?.(dirent.name))
    ) {
      return;
    }

    await fs.remove(direntPath);
  });

  await Promise.all(promises);
};

// Exported for tests
export { pruneLayoutsIndexDir, writeEmailLayoutDirFromBundle };
