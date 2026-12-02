/*
 * Helpers for `knock mapi`, the generic management API command.
 *
 * Everything here is pure (no network, no oclif) so it can be unit tested on
 * its own. The command wires these together.
 */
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
 * key=value parsing, for --param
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
