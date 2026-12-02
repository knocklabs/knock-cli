/*
 * Helpers for `knock mapi`, the generic management API command.
 *
 * Everything here is pure (no network, no oclif) so it can be unit tested on
 * its own. The command wires these together.
 */
import * as fs from "fs-extra";

import { AnyObj } from "./object.isomorphic";

export const MAPI_VERSION_PREFIX = "/v1";

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

export type QueryValue = string | string[];
export type QueryParams = Record<string, QueryValue>;

export class MapiInputError extends Error {}

/*
 * Path handling
 */

export type ResolvedMapiPath = {
  // The path under /v1, always starting with "/", with each segment encoded.
  subpath: string;
  // Query params found in the path's own query string, if any.
  query: QueryParams;
};

/*
 * Turns what the user typed into a path under /v1 that is safe to request.
 *
 * The token is sent with every request, so the result must never point at
 * another host, and must never climb out of /v1 into control's /private,
 * /agent or /graphql scopes. Accepts `tags`, `/tags`, `/v1/tags` and
 * `/webhooks?active=true`.
 */
export const resolveMapiPath = (
  input: string,
  apiOrigin: string,
): ResolvedMapiPath => {
  const raw = input.trim();

  if (!raw) {
    throw new MapiInputError("Pass a management API path, such as /tags.");
  }

  // Control characters and whitespace have no place in a path, and a space is
  // a common sign of a missing quote in the shell.
  // eslint-disable-next-line no-control-regex
  if (/[\s\u0000-\u001F\u007F]/.test(raw)) {
    throw new MapiInputError(
      `Invalid path "${input}": it contains whitespace or control characters.`,
    );
  }

  // Every path is encoded and put under /v1, so `user:123/feeds` is just a
  // path. Only refuse input that is plainly a URL.
  if (/^[a-z][\d+.a-z-]*:\/\//i.test(raw) || raw.startsWith("//")) {
    throw new MapiInputError(
      `Invalid path "${input}": pass a path under /v1, such as /tags, not a URL.`,
    );
  }

  if (raw.includes("\\")) {
    throw new MapiInputError(
      `Invalid path "${input}": backslashes aren't allowed.`,
    );
  }

  if (raw.includes("#")) {
    throw new MapiInputError(
      `Invalid path "${input}": a fragment (#) isn't allowed.`,
    );
  }

  const queryStart = raw.indexOf("?");
  const pathPart = queryStart === -1 ? raw : raw.slice(0, queryStart);
  const queryPart = queryStart === -1 ? "" : raw.slice(queryStart + 1);

  const segments = pathPart.split("/").filter((s) => s !== "");

  const decoded = segments.map((segment) => {
    let value: string;
    try {
      value = decodeURIComponent(segment);
    } catch {
      throw new MapiInputError(
        `Invalid path "${input}": "${segment}" isn't valid percent-encoding.`,
      );
    }

    if (value === "." || value === "..") {
      throw new MapiInputError(
        `Invalid path "${input}": "." and ".." segments aren't allowed.`,
      );
    }

    if (value.includes("/") || value.includes("\\")) {
      throw new MapiInputError(
        `Invalid path "${input}": encoded slashes aren't allowed.`,
      );
    }

    return value;
  });

  // Accept a leading /v1, since that's how the API docs write paths.
  if (decoded[0] === MAPI_VERSION_PREFIX.slice(1)) decoded.shift();

  if (decoded.length === 0) {
    throw new MapiInputError(
      `Invalid path "${input}": pass a path under /v1, such as /tags.`,
    );
  }

  const subpath = "/" + decoded.map((s) => encodeURIComponent(s)).join("/");

  // Belt and braces: the URL the client will build (axios joins the full
  // API origin, path included, with /v1/...) must stay under <origin>/v1/.
  const base = mapiBaseUrl(apiOrigin);
  const url = new URL(base + subpath);
  if (url.origin !== new URL(base).origin || !url.href.startsWith(base + "/")) {
    throw new MapiInputError(
      `Invalid path "${input}": it resolves outside the management API.`,
    );
  }

  return { subpath, query: parseQueryString(queryPart) };
};

/*
 * The base every request goes to: the API origin as configured (a path
 * prefix included, as axios keeps it), plus /v1.
 */
export const mapiBaseUrl = (apiOrigin: string): string =>
  apiOrigin.replace(/\/+$/, "") + MAPI_VERSION_PREFIX;

const parseQueryString = (query: string): QueryParams => {
  const params: QueryParams = {};
  if (!query) return params;

  for (const [key, value] of new URLSearchParams(query)) {
    addQueryParam(params, key, value);
  }

  return params;
};

export const addQueryParam = (
  params: QueryParams,
  key: string,
  value: string,
): void => {
  const existing = params[key];
  if (existing === undefined) {
    params[key] = value;
  } else if (Array.isArray(existing)) {
    existing.push(value);
  } else {
    params[key] = [existing, value];
  }
};

/*
 * key=value parsing, for --field, --raw-field and --param
 */

export const splitKeyValue = (
  input: string,
  flagName: string,
): [string, string] => {
  const idx = input.indexOf("=");
  if (idx <= 0) {
    throw new MapiInputError(`Invalid ${flagName} "${input}": use key=value.`);
  }

  return [input.slice(0, idx), input.slice(idx + 1)];
};

/*
 * Reads a value that may point at a file (`@path`) or stdin (`@-`).
 */
export type ValueReaders = {
  readFile: (path: string) => Promise<string>;
  readStdin: () => Promise<string>;
};

export const defaultValueReaders = (): ValueReaders => {
  // Stdin can be read only once, so every @- in one run shares the text.
  let stdin: Promise<string> | undefined;

  return {
    readFile: async (path: string) => {
      try {
        return await fs.readFile(path, "utf8");
      } catch {
        throw new MapiInputError(`Could not read file "${path}".`);
      }
    },
    readStdin: () => {
      stdin ??= readAllStdin(
        "Nothing on stdin. Pipe the value in, or use @<file>.",
      );
      return stdin;
    },
  };
};

export const readAllStdin = async (ttyMessage: string): Promise<string> => {
  if (process.stdin.isTTY) throw new MapiInputError(ttyMessage);

  const chunks: Buffer[] = [];
  for await (const chunk of process.stdin) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }

  return Buffer.concat(chunks).toString("utf8");
};

const maybeReadValue = async (
  value: string,
  readers: ValueReaders,
): Promise<{ value: string; fromSource: boolean }> => {
  if (value === "@-") {
    return { value: await readers.readStdin(), fromSource: true };
  }

  if (value.startsWith("@") && value.length > 1) {
    return { value: await readers.readFile(value.slice(1)), fromSource: true };
  }

  return { value, fromSource: false };
};

/*
 * Typed values follow `gh api -F`: true, false, null and integers become JSON
 * values. Anything else, including file contents, stays a string.
 */
export const parseTypedValue = (value: string): unknown => {
  if (value === "true") return true;
  if (value === "false") return false;
  if (value === "null") return null;
  if (/^-?(0|[1-9]\d*)$/.test(value)) {
    const num = Number(value);
    // Keep integers too big for a JS number as strings, so no digits are lost.
    if (Number.isSafeInteger(num)) return num;
  }

  return value;
};

/*
 * Parses a field key into its path, using `gh api` syntax:
 *
 *   name          => ["name"]
 *   template[subject] => ["template", "subject"]
 *   tags[]        => ["tags", ""]   ("" means "append to an array")
 */
export const parseFieldKey = (key: string): string[] => {
  const match = /^([^[\]]+)((?:\[[^[\]]*])*)$/.exec(key);
  if (!match) {
    throw new MapiInputError(
      `Invalid field key "${key}": use name, name[key] or name[] syntax.`,
    );
  }

  const [, head, rest] = match;
  const parts = [head];
  for (const m of rest.matchAll(/\[([^[\]]*)]/g)) parts.push(m[1]);

  const appendIdx = parts.indexOf("");
  if (appendIdx !== -1 && appendIdx !== parts.length - 1) {
    throw new MapiInputError(
      `Invalid field key "${key}": [] is only allowed at the end.`,
    );
  }

  return parts;
};

const isPlainObject = (value: unknown): value is AnyObj =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export const setFieldValue = (
  target: AnyObj,
  key: string,
  value: unknown,
): void => {
  const parts = parseFieldKey(key);
  if (parts.includes("__proto__")) {
    throw new MapiInputError(
      `Invalid field key "${key}": __proto__ isn't allowed.`,
    );
  }

  let node: AnyObj = target;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    const isLast = i === parts.length - 1;
    const nextIsAppend = parts[i + 1] === "";

    if (isLast) {
      if (Object.hasOwn(node, part) && isPlainObject(node[part])) {
        throw new MapiInputError(
          `Field "${key}" conflicts with nested fields set under the same name.`,
        );
      }

      node[part] = value;
      return;
    }

    if (nextIsAppend) {
      const existing = Object.hasOwn(node, part) ? node[part] : undefined;
      if (existing === undefined) {
        node[part] = [value];
      } else if (Array.isArray(existing)) {
        existing.push(value);
      } else {
        throw new MapiInputError(
          `Field "${key}" conflicts with a non-array value set under "${part}".`,
        );
      }

      return;
    }

    if (!Object.hasOwn(node, part)) {
      node[part] = {};
    } else if (!isPlainObject(node[part])) {
      throw new MapiInputError(
        `Field "${key}" conflicts with a value already set under "${part}".`,
      );
    }

    node = node[part] as AnyObj;
  }
};

export type FieldInput = { raw: boolean; input: string };

/*
 * Builds the body (or, on GET, the query) from --field and --raw-field, in
 * the order they were typed.
 */
export const buildFields = async (
  fields: FieldInput[],
  readers: ValueReaders = defaultValueReaders(),
): Promise<AnyObj> => {
  const body: AnyObj = {};

  for (const { raw, input } of fields) {
    const flagName = raw ? "--raw-field" : "--field";
    const [key, rawValue] = splitKeyValue(input, flagName);

    // -f never reads files: its value is always the literal string. Fields
    // are read one at a time, in order, since @- can only be read once.
    const { value, fromSource } = raw
      ? { value: rawValue, fromSource: false }
      : // eslint-disable-next-line no-await-in-loop
        await maybeReadValue(rawValue, readers);

    const parsed = raw || fromSource ? value : parseTypedValue(value);
    setFieldValue(body, key, parsed);
  }

  return body;
};

/*
 * Turns a body built from fields into query params, for GET requests. Nested
 * keys are written back in bracket form, which control's Plug parser reads.
 */
export const fieldsToQuery = (fields: AnyObj): QueryParams => {
  const params: QueryParams = {};

  const walk = (prefix: string, value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) {
        if (isPlainObject(item) || Array.isArray(item)) {
          throw new MapiInputError(
            `Field "${prefix}" can't hold objects in a query string. Use -X POST or --input.`,
          );
        }

        addQueryParam(params, `${prefix}[]`, item === null ? "" : String(item));
      }
    } else if (isPlainObject(value)) {
      for (const [k, v] of Object.entries(value)) walk(`${prefix}[${k}]`, v);
    } else {
      addQueryParam(params, prefix, value === null ? "" : String(value));
    }
  };

  for (const [k, v] of Object.entries(fields)) walk(k, v);
  return params;
};

/*
 * Headers
 */

// The command sets these itself. Letting -H replace them could send the
// token somewhere else, or authenticate as someone else.
const RESERVED_HEADERS = new Set([
  "authorization",
  "host",
  "x-knock-client-id",
]);

export const parseHeaders = (inputs: string[]): Record<string, string> => {
  const headers: Record<string, string> = {};

  for (const input of inputs) {
    const idx = input.indexOf(":");
    if (idx <= 0) {
      throw new MapiInputError(
        `Invalid --header "${input}": use "Name: value".`,
      );
    }

    const name = input.slice(0, idx).trim();
    const value = input.slice(idx + 1).trim();

    if (!/^[\w!#$%&'*+.^`|~-]+$/.test(name)) {
      throw new MapiInputError(`Invalid header name "${name}".`);
    }

    if (RESERVED_HEADERS.has(name.toLowerCase())) {
      throw new MapiInputError(
        `The ${name} header is set by the CLI and can't be overridden.`,
      );
    }

    headers[name] = value;
  }

  return headers;
};

/*
 * Method
 */

export const resolveMethod = (
  method: string | undefined,
  hasBody: boolean,
): HttpMethod => {
  if (!method) return hasBody ? "POST" : "GET";

  const upper = method.toUpperCase();
  if (!(HTTP_METHODS as readonly string[]).includes(upper)) {
    throw new MapiInputError(
      `Invalid method "${method}". Use one of ${HTTP_METHODS.join(", ")}.`,
    );
  }

  return upper as HttpMethod;
};

/*
 * Output helpers
 */

const SECRET_HEADERS = new Set([
  "cookie",
  "set-cookie",
  "proxy-authorization",
  "x-api-key",
]);

export const redactHeaders = (
  headers: Record<string, unknown>,
): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(headers)) {
    if (value === undefined || value === null) continue;

    const lower = name.toLowerCase();
    out[name] =
      lower === "authorization"
        ? "Bearer ***"
        : SECRET_HEADERS.has(lower)
        ? "***"
        : value;
  }

  return out;
};

export const buildQueryString = (params: QueryParams): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value])
      search.append(key, v);
  }

  const str = search.toString();
  return str ? `?${str}` : "";
};

export const formatBody = (data: unknown, pretty: boolean): string => {
  if (data === undefined || data === null || data === "") return "";
  if (typeof data === "string") return data;
  return pretty ? JSON.stringify(data, null, 2) : JSON.stringify(data);
};

/*
 * oclif hands back -F and -f values as two separate lists, which loses the
 * order they were typed in. Order matters for repeated array fields
 * (`-F tags[]=1 -f tags[]=a`), so recover it from argv. Falls back to "all
 * -F, then all -f" if argv doesn't line up with what oclif parsed.
 */
export const orderFieldInputs = (
  argv: string[],
  typed: string[],
  raw: string[],
): FieldInput[] => {
  const ordered: FieldInput[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--") break;

    const long = /^--(field|raw-field)(?:=(.*))?$/s.exec(arg);
    if (long) {
      const value = long[2] ?? argv[++i];
      if (value !== undefined) {
        ordered.push({ raw: long[1] === "raw-field", input: value });
      }

      continue;
    }

    const short = /^-([Ff])(.*)$/s.exec(arg);
    if (short) {
      const inline = short[2].startsWith("=") ? short[2].slice(1) : short[2];
      const value = inline === "" ? argv[++i] : inline;
      if (value !== undefined) {
        ordered.push({ raw: short[1] === "f", input: value });
      }
    }
  }

  const sameAs = (list: string[], isRaw: boolean) => {
    const got = ordered.filter((f) => f.raw === isRaw).map((f) => f.input);
    return got.length === list.length && got.every((v, i) => v === list[i]);
  };

  if (sameAs(typed, false) && sameAs(raw, true)) return ordered;

  return [
    ...typed.map((input) => ({ raw: false, input })),
    ...raw.map((input) => ({ raw: true, input })),
  ];
};

export const mergeQueryParams = (
  target: QueryParams,
  source: QueryParams,
): void => {
  for (const [key, value] of Object.entries(source)) {
    for (const v of Array.isArray(value) ? value : [value]) {
      addQueryParam(target, key, v);
    }
  }
};
