import * as jsonlint from "@knocklabs/jsonlint";
import * as fs from "fs-extra";

import { JsonSyntaxError } from "@/lib/helpers/error";
import { AnyObj } from "@/lib/helpers/object.isomorphic";

// Use double spaces (instead of tabs) when writing a json file, this matches
// how jsonlint parses and prints out human readable error messages in the
// `readJson` function below.
export const DOUBLE_SPACES = "  ";

/*
 * Parses a json string with it into an object with jsonlint.
 */
export type ParsedJson = AnyObj;
type MaybeParsedJson = ParsedJson | undefined;
export type ParseJsonResult = [MaybeParsedJson, JsonSyntaxError[]];

export const parseJson = (json: string): ParseJsonResult => {
  let payload: MaybeParsedJson;
  const errors: JsonSyntaxError[] = [];

  try {
    payload = jsonlint.parse(json) as AnyObj;
  } catch (error) {
    // https://github.com/knocklabs/repackage/tree/main/packages/jsonlint
    if (!(error instanceof SyntaxError)) throw error;

    errors.push(new JsonSyntaxError(error.message));
  }

  return [payload, errors];
};

/*
 * Tries to parse a json string and returns the parsed JSON object if successful,
 * otherwise returns the original string.
 */
type MaybeParseJsonResult = ParsedJson | string;
export const tryJsonParse = (maybeJson: string): MaybeParseJsonResult => {
  try {
    const data = JSON.parse(maybeJson);
    return data;
  } catch {
    return maybeJson;
  }
};

/*
 * Like `tryJsonParse`, but for flags that take either a plain id or a JSON
 * reference, such as a recipient or an actor.
 *
 * - A bare number, such as `12`, is kept as the string given ("12"), with
 *   every digit of a long id.
 * - A numeric id inside a JSON list or object reference, such as `[12]` or
 *   `{"id": 12, "collection": "c"}`, is also sent as a string, from its source
 *   text. Other numbers in an object are left as numbers.
 * - A JSON string, object or array is parsed; `null` stays null.
 * - Anything else (a boolean or a non-JSON value) returns the original string.
 */
class JsonNumber {
  readonly source: string;
  readonly value: number;

  constructor(source: string, value: number) {
    this.source = source;
    this.value = value;
  }
}

type ReviverContext = { source?: string };

const parseKeepingNumberSource = (json: string): unknown =>
  JSON.parse(json, (_key: string, value: unknown, context?: ReviverContext) =>
    typeof value === "number"
      ? new JsonNumber(context?.source ?? String(value), value)
      : value,
  );

const isPlainObj = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const restoreNumbers = (value: unknown): unknown => {
  if (value instanceof JsonNumber) return value.value;
  if (Array.isArray(value)) return value.map((v) => restoreNumbers(v));
  if (isPlainObj(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, restoreNumbers(v)]),
    );
  }

  return value;
};

// A single recipient or actor reference: a numeric id, or the `id` of an
// object reference, becomes a string.
const restoreRef = (value: unknown): unknown => {
  if (value instanceof JsonNumber) return value.source;
  if (isPlainObj(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        k === "id" && v instanceof JsonNumber ? v.source : restoreNumbers(v),
      ]),
    );
  }

  return restoreNumbers(value);
};

type MaybeParseJsonRefResult = ParsedJson | unknown[] | string | null;
export const tryJsonParseRef = (maybeJson: string): MaybeParseJsonRefResult => {
  let data: unknown;
  try {
    data = parseKeepingNumberSource(maybeJson);
  } catch {
    return maybeJson;
  }

  if (data === null || typeof data === "string") return data;
  if (data instanceof JsonNumber) return data.source;
  if (Array.isArray(data)) return data.map((v) => restoreRef(v));
  if (isPlainObj(data)) return restoreRef(data) as ParsedJson;

  return maybeJson;
};

/*
 * Reads a JSON file and then parses it into an object.
 *
 * Like the `readJson` method of `fs-extra`, but parse with jsonlint instead
 * so we can return a more human friendly error.
 *
 *  For example, instead of this error:
 *    SyntaxError: ...: Unexpected token } in JSON at position 972
 *
 *  Return a more friendly error with a line number, like this:
 *    Error: Parse error on line 39:
 *    ...type": "channel",    }
 *    ------------------------^
 *    Expecting 'STRING', got '}'
 */
export const readJson = async (filePath: string): Promise<ParseJsonResult> => {
  const json = await fs.readFile(filePath, "utf8");

  return parseJson(json);
};
