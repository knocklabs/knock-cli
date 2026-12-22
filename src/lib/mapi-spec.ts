/*
 * The management API's OpenAPI spec, for `knock mapi list` and
 * `knock mapi --describe`.
 *
 * Control renders it at GET /v1/openapi without auth. It's cached per API
 * origin in the CLI's cache dir for a day. Nothing here is required to send a
 * request: if the spec can't be loaded, `knock mapi` still works.
 */
import { createHash } from "node:crypto";
import * as path from "node:path";

import * as fs from "fs-extra";

import { AnyObj } from "@/lib/helpers/object.isomorphic";

import { HTTP_METHODS, HttpMethod, MAPI_VERSION_PREFIX } from "./helpers/mapi";

export const SPEC_TTL_MS = 24 * 60 * 60 * 1000;
// After a failed fetch, requests skip fetching for this long, so an
// unreachable spec doesn't slow every `knock mapi` call down.
export const SPEC_FAILURE_BACKOFF_MS = 10 * 60 * 1000;

export type MapiParam = {
  name: string;
  in: "path" | "query" | "header" | "cookie";
  required: boolean;
  description?: string;
};

export type MapiOperation = {
  method: HttpMethod;
  // The path template under /v1, e.g. "/sources/{key}/logs".
  path: string;
  operationId?: string;
  summary?: string;
  description?: string;
  tags: string[];
  params: MapiParam[];
  hasBody: boolean;
};

export type MapiSpec = {
  operations: MapiOperation[];
  fetchedAt: number;
  // True when the spec came from an expired cache because a fetch failed.
  stale: boolean;
};

type CacheFile = { origin: string; fetchedAt: number; spec: AnyObj };

/*
 * Parsing
 */

const asString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

/*
 * Resolves a parameter, following a local $ref into
 * #/components/parameters if there is one. Returns undefined for anything
 * that isn't a usable parameter.
 */
const resolveParam = (spec: AnyObj, raw: unknown): MapiParam | undefined => {
  let p = raw as AnyObj | undefined;

  const ref = typeof p?.$ref === "string" ? (p.$ref as string) : undefined;
  if (ref) {
    const match = /^#\/components\/parameters\/(.+)$/.exec(ref);
    const components = (spec?.components ?? {}) as AnyObj;
    const shared = (components.parameters ?? {}) as AnyObj;
    p = match ? (shared[match[1]] as AnyObj | undefined) : undefined;
  }

  if (!p || typeof p.name !== "string" || typeof p.in !== "string") {
    return undefined;
  }

  return {
    name: p.name,
    in: p.in as MapiParam["in"],
    required: Boolean(p.required) || p.in === "path",
    description: asString(p.description),
  };
};

export const parseSpec = (spec: AnyObj): MapiOperation[] => {
  const operations: MapiOperation[] = [];
  const paths = (spec?.paths ?? {}) as AnyObj;

  for (const [fullPath, rawItem] of Object.entries(paths)) {
    if (!fullPath.startsWith(MAPI_VERSION_PREFIX + "/")) continue;
    if (typeof rawItem !== "object" || rawItem === null) continue;
    const item = rawItem as AnyObj;

    const subpath = fullPath.slice(MAPI_VERSION_PREFIX.length);
    const shared = Array.isArray(item.parameters) ? item.parameters : [];

    for (const method of HTTP_METHODS) {
      const rawOp: unknown = item[method.toLowerCase()];
      if (typeof rawOp !== "object" || rawOp === null) continue;
      const op = rawOp as AnyObj;

      // An operation-level param replaces a path-level one with the same
      // name and location, as OpenAPI specifies.
      const merged = new Map<string, MapiParam>();
      for (const raw of [
        ...shared,
        ...(Array.isArray(op.parameters) ? op.parameters : []),
      ]) {
        const p = resolveParam(spec, raw);
        if (p) merged.set(`${p.in}:${p.name}`, p);
      }

      const params = [...merged.values()];

      operations.push({
        method,
        path: subpath,
        operationId: asString(op.operationId),
        summary: asString(op.summary),
        description: asString(op.description),
        tags: Array.isArray(op.tags)
          ? op.tags.filter((t: unknown) => typeof t === "string")
          : [],
        params,
        hasBody: typeof op.requestBody === "object" && op.requestBody !== null,
      });
    }
  }

  // Plain code-point order, so /commits/promote sorts before /commits/{id}.
  return operations.sort((a, b) =>
    a.path === b.path
      ? HTTP_METHODS.indexOf(a.method) - HTTP_METHODS.indexOf(b.method)
      : a.path < b.path
      ? -1
      : 1,
  );
};

/*
 * Matching a concrete path to a template
 */

const splitPath = (p: string): string[] => p.split("/").filter(Boolean);

const isTemplateSegment = (segment: string): boolean =>
  /^{[^{}]+}$/.test(segment);

const safeDecode = (segment: string): string => {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/*
 * Returns the number of literal segments matched, or -1 for no match. More
 * literal segments win, so /commits/promote beats /commits/{id}.
 */
const matchScore = (template: string, subpath: string): number => {
  const t = splitPath(template);
  const s = splitPath(subpath).map((seg) => safeDecode(seg));
  if (t.length !== s.length) return -1;

  let literals = 0;
  for (const [i, segment] of t.entries()) {
    if (isTemplateSegment(segment)) continue;
    if (segment !== s[i]) return -1;
    literals++;
  }

  return literals;
};

/*
 * Finds the operations whose template matches a concrete path, best match
 * first. Pass a method to narrow it to one.
 */
export const matchOperations = (
  operations: MapiOperation[],
  subpath: string,
  method?: HttpMethod,
): MapiOperation[] => {
  const methods = method ? [method] : HTTP_METHODS;
  const matches: MapiOperation[] = [];

  // Judge each method on its own: a literal PUT /commits/promote shouldn't
  // hide GET /commits/{id}, which the server also serves for that path.
  for (const m of methods) {
    const scored = operations
      .filter((op) => op.method === m)
      .map((op) => ({ op, score: matchScore(op.path, subpath) }))
      .filter(({ score }) => score >= 0);

    if (scored.length === 0) continue;

    // Keep only the most specific template, so a literal route hides the
    // parameterised one it overlaps with.
    const best = Math.max(...scored.map(({ score }) => score));
    matches.push(
      ...scored.filter(({ score }) => score === best).map(({ op }) => op),
    );
  }

  return matches;
};

export const matchOperation = (
  operations: MapiOperation[],
  method: HttpMethod,
  subpath: string,
): MapiOperation | undefined => matchOperations(operations, subpath, method)[0];

/*
 * Facts about an operation
 */

export const acceptsQueryParam = (op: MapiOperation, name: string): boolean =>
  op.params.some((p) => p.in === "query" && p.name === name);

export const isEnvironmentScoped = (op: MapiOperation): boolean =>
  acceptsQueryParam(op, "environment");

/*
 * What to do with a branch param on an endpoint. A branch the user typed is
 * sent (with a warning if the spec doesn't list one). A branch that only
 * came from .knockbranch is dropped where the endpoint takes none, along with
 * the environment stored next to it (see matchSpec in commands/mapi), so the
 * file can't change what a request like GET /tags does.
 */
export const branchHandling = (
  op: MapiOperation,
  fromBranchFile: boolean,
): "send" | "drop" | "warn" => {
  if (acceptsQueryParam(op, "branch")) return "send";
  return fromBranchFile ? "drop" : "warn";
};

/*
 * Final path segments of PUT and POST actions that can't be taken back:
 * commit and promote changes, revert a commit, send, run or cancel a
 * broadcast, run a workflow or warehouse sync, discard changes, and reset
 * the preference center. Deletes and archives are DELETE requests.
 */
export const ONE_WAY_ACTIONS = new Set([
  "promote",
  "revert",
  "send",
  "run",
  "cancel",
  "discard",
  "reset",
]);

const isWrite = (method: HttpMethod): boolean =>
  method === "PUT" || method === "POST" || method === "PATCH";

/*
 * Whether a request should ask first. With the spec, the template decides,
 * so PUT /workflows/{key} for a workflow keyed "run" is a plain upsert.
 */
export const isDestructiveOperation = (op: MapiOperation): boolean => {
  if (op.method === "DELETE") return true;
  if (!isWrite(op.method)) return false;

  // PUT /v1/commits commits every change in the environment.
  if (op.path === "/commits") return true;

  const last = splitPath(op.path).pop() ?? "";
  return !isTemplateSegment(last) && ONE_WAY_ACTIONS.has(last);
};

/*
 * Without the spec there's no template, so judge the concrete path. This can
 * ask about a resource whose key happens to be "run", which is the safe way
 * to be wrong.
 */
export const isDestructiveRequest = (
  method: HttpMethod,
  subpath: string,
): boolean => {
  if (method === "DELETE") return true;
  if (!isWrite(method)) return false;

  const segments = splitPath(subpath).map((seg) => safeDecode(seg));
  if (segments.length === 1 && segments[0] === "commits") return true;

  return ONE_WAY_ACTIONS.has(segments.at(-1) ?? "");
};

/*
 * Loading, with a cache
 */

// Wrapped in an object so tests can point the cache somewhere else.
export const specCache = {
  dir: (config: { cacheDir: string }): string => config.cacheDir,
};

const cacheFilePath = (cacheDir: string, apiOrigin: string): string => {
  const hash = createHash("sha256")
    .update(apiOrigin)
    .digest("hex")
    .slice(0, 12);
  return path.join(cacheDir, `mapi-openapi-${hash}.json`);
};

const readCache = async (file: string): Promise<CacheFile | undefined> => {
  try {
    const data = (await fs.readJson(file)) as CacheFile;
    if (typeof data?.fetchedAt !== "number" || !data.spec) return undefined;
    return data;
  } catch {
    return undefined;
  }
};

export type FetchSpec = (apiOrigin: string) => Promise<AnyObj>;
export type LoadSpecOpts = {
  cacheDir: string;
  apiOrigin: string;
  refresh?: boolean;
  now?: () => number;
  fetchSpec: FetchSpec;
  debug?: (msg: string) => void;
  // Skip the fetch for a while after a failed one. `knock mapi list` and
  // --describe leave this off and always try.
  backoffAfterFailure?: boolean;
};

const readFailedAt = async (file: string): Promise<number | undefined> => {
  try {
    const data = await fs.readJson(file);
    return typeof data?.failedAt === "number" ? data.failedAt : undefined;
  } catch {
    return undefined;
  }
};

/*
 * Returns the spec from cache when it's fresh, otherwise fetches it. When the
 * fetch fails, falls back to an expired cache, marked stale. Throws only when
 * there is no spec at all.
 */
export const loadSpec = async (opts: LoadSpecOpts): Promise<MapiSpec> => {
  const now = opts.now ?? Date.now;
  const file = cacheFilePath(opts.cacheDir, opts.apiOrigin);
  const cached = await readCache(file);

  const fresh =
    cached &&
    cached.origin === opts.apiOrigin &&
    now() - cached.fetchedAt < SPEC_TTL_MS &&
    now() >= cached.fetchedAt;

  if (cached && fresh && !opts.refresh) {
    return {
      operations: parseSpec(cached.spec),
      fetchedAt: cached.fetchedAt,
      stale: false,
    };
  }

  const usableCache = cached && cached.origin === opts.apiOrigin;
  const failureFile = `${file}.failed`;

  if (opts.backoffAfterFailure && !opts.refresh) {
    const failedAt = await readFailedAt(failureFile);
    if (failedAt !== undefined && now() - failedAt < SPEC_FAILURE_BACKOFF_MS) {
      if (usableCache) {
        return {
          operations: parseSpec(cached.spec),
          fetchedAt: cached.fetchedAt,
          stale: true,
        };
      }

      throw new Error("the last fetch failed less than 10 minutes ago");
    }
  }

  try {
    const spec = await opts.fetchSpec(opts.apiOrigin);
    const fetchedAt = now();

    try {
      await fs.outputJson(file, { origin: opts.apiOrigin, fetchedAt, spec });
      await fs.remove(failureFile);
    } catch (error) {
      opts.debug?.(`Could not cache the spec: ${(error as Error).message}`);
    }

    return { operations: parseSpec(spec), fetchedAt, stale: false };
  } catch (error) {
    try {
      await fs.outputJson(failureFile, { failedAt: now() });
    } catch {
      // Not being able to note the failure only costs a retry next time.
    }

    if (usableCache) {
      opts.debug?.(
        `Using the cached spec, since fetching failed: ${
          (error as Error).message
        }`,
      );
      return {
        operations: parseSpec(cached!.spec),
        fetchedAt: cached!.fetchedAt,
        stale: true,
      };
    }

    throw error;
  }
};
