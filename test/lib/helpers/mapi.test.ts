import {
  buildFields,
  buildQueryString,
  fieldsToQuery,
  formatBody,
  mapiBaseUrl,
  MapiInputError,
  orderFieldInputs,
  parseFieldKey,
  parseHeaders,
  parseTypedValue,
  redactHeaders,
  resolveMapiPath,
  resolveMethod,
  splitKeyValue,
  ValueReaders,
} from "@/lib/helpers/mapi";

import { expect } from "../../support/oclif-test";

const ORIGIN = "https://control.knock.app";

const readers = (
  files: Record<string, string> = {},
  stdin = "",
): ValueReaders => ({
  readFile: async (path) => {
    if (!(path in files)) throw new MapiInputError(`missing ${path}`);
    return files[path];
  },
  readStdin: async () => stdin,
});

describe("lib/helpers/mapi", () => {
  describe("resolveMapiPath", () => {
    const ok: [string, string][] = [
      ["/tags", "/tags"],
      ["tags", "/tags"],
      ["/v1/tags", "/tags"],
      ["v1/tags", "/tags"],
      ["/tags/", "/tags"],
      ["//tags".slice(1), "/tags"],
      ["/sources/stripe/logs", "/sources/stripe/logs"],
      ["/tags/beta%20users", "/tags/beta%20users"],
      ["/tags/caf%C3%A9", "/tags/caf%C3%A9"],
      ["/tags/user@x", "/tags/user%40x"],
      ["/v1/v1", "/v1"],
      ["user:123/feeds", "/user%3A123/feeds"],
      ["http:/evil.test", "/http%3A/evil.test"],
    ];

    for (const [input, subpath] of ok) {
      it(`accepts ${input}`, () => {
        expect(resolveMapiPath(input, ORIGIN).subpath).to.equal(subpath);
      });
    }

    it("parses a query string into params, keeping repeats", () => {
      expect(
        resolveMapiPath(
          "/webhooks?active=true&event_type=a&event_type=b",
          ORIGIN,
        ),
      ).to.deep.equal({
        subpath: "/webhooks",
        query: { active: "true", event_type: ["a", "b"] },
      });
    });

    const bad: [string, RegExp][] = [
      ["", /Pass a management API path/],
      ["/", /pass a path under \/v1/],
      ["/v1", /pass a path under \/v1/],
      ["/v1/", /pass a path under \/v1/],
      ["https://evil.test/v1/tags", /not a URL/],
      ["//evil.test/v1/tags", /not a URL/],
      ["/../private/tasks/run", /"\." and "\.\." segments/],
      ["/tags/../../private", /"\." and "\.\." segments/],
      ["/%2e%2e/private", /"\." and "\.\." segments/],
      ["/%2E%2E/private", /"\." and "\.\." segments/],
      ["/a/%2E/b", /"\." and "\.\." segments/],
      ["/tags/a%2Fb", /encoded slashes/],
      ["/tags/a%5Cb", /encoded slashes/],
      ["/tags\\..\\private", /backslashes/],
      ["/tags#frag", /fragment/],
      ["/tags/a b", /whitespace/],
      ["/tags/\u0000", /control characters/],
      ["/tags/%zz", /percent-encoding/],
    ];

    for (const [input, message] of bad) {
      it(`rejects ${JSON.stringify(input)}`, () => {
        expect(() => resolveMapiPath(input, ORIGIN)).to.throw(
          MapiInputError,
          message,
        );
      });
    }

    it("keeps a path prefix in the API origin", () => {
      expect(
        resolveMapiPath("/tags", "https://proxy.local/knock/").subpath,
      ).to.equal("/tags");
      expect(mapiBaseUrl("https://proxy.local/knock/")).to.equal(
        "https://proxy.local/knock/v1",
      );
    });

    it("works with an origin that has a port", () => {
      expect(
        resolveMapiPath("/tags", "http://localhost:4000").subpath,
      ).to.equal("/tags");
    });
  });

  describe("splitKeyValue", () => {
    it("splits on the first =", () => {
      expect(splitKeyValue("a=b=c", "--param")).to.deep.equal(["a", "b=c"]);
      expect(splitKeyValue("a=", "--param")).to.deep.equal(["a", ""]);
    });

    it("rejects input with no key", () => {
      expect(() => splitKeyValue("=b", "--param")).to.throw(/key=value/);
      expect(() => splitKeyValue("ab", "--field")).to.throw(
        /Invalid --field "ab"/,
      );
    });
  });

  describe("parseTypedValue", () => {
    it("parses booleans, null and safe integers", () => {
      expect(parseTypedValue("true")).to.equal(true);
      expect(parseTypedValue("false")).to.equal(false);
      expect(parseTypedValue("null")).to.equal(null);
      expect(parseTypedValue("42")).to.equal(42);
      expect(parseTypedValue("-7")).to.equal(-7);
      expect(parseTypedValue("0")).to.equal(0);
    });

    it("keeps everything else as a string", () => {
      expect(parseTypedValue("1.5")).to.equal("1.5");
      expect(parseTypedValue("007")).to.equal("007");
      expect(parseTypedValue("True")).to.equal("True");
      expect(parseTypedValue("")).to.equal("");
      expect(parseTypedValue("12345678901234567890")).to.equal(
        "12345678901234567890",
      );
    });
  });

  describe("parseFieldKey", () => {
    it("parses plain, nested and append keys", () => {
      expect(parseFieldKey("name")).to.deep.equal(["name"]);
      expect(parseFieldKey("tag[description]")).to.deep.equal([
        "tag",
        "description",
      ]);
      expect(parseFieldKey("a[b][c]")).to.deep.equal(["a", "b", "c"]);
      expect(parseFieldKey("tags[]")).to.deep.equal(["tags", ""]);
      expect(parseFieldKey("a[b][]")).to.deep.equal(["a", "b", ""]);
    });

    it("rejects malformed keys", () => {
      expect(() => parseFieldKey("a[b")).to.throw(MapiInputError);
      expect(() => parseFieldKey("[a]")).to.throw(MapiInputError);
      expect(() => parseFieldKey("a[][b]")).to.throw(/only allowed at the end/);
    });
  });

  describe("buildFields", () => {
    it("builds a nested body with typed and raw values", async () => {
      const body = await buildFields(
        [
          { raw: true, input: "tag[description]=Beta" },
          { raw: false, input: "tag[count]=3" },
          { raw: true, input: "tag[raw_count]=3" },
          { raw: false, input: "tags[]=a" },
          { raw: false, input: "tags[]=true" },
        ],
        readers(),
      );

      expect(body).to.deep.equal({
        tag: { description: "Beta", count: 3, raw_count: "3" },
        tags: ["a", true],
      });
    });

    it("reads @file and @- for typed fields, as strings", async () => {
      const body = await buildFields(
        [
          { raw: false, input: "html=@welcome.html" },
          { raw: false, input: "count=@count.txt" },
          { raw: false, input: "notes=@-" },
        ],
        readers(
          { "welcome.html": "<p>Hi</p>", "count.txt": "3" },
          "stdin text",
        ),
      );

      expect(body).to.deep.equal({
        html: "<p>Hi</p>",
        count: "3",
        notes: "stdin text",
      });
    });

    it("never reads files for raw fields", async () => {
      const body = await buildFields(
        [{ raw: true, input: "handle=@knock" }],
        readers(),
      );
      expect(body).to.deep.equal({ handle: "@knock" });
    });

    it("refuses __proto__ keys, so nothing global is touched", async () => {
      for (const input of [
        "__proto__[admin]=true",
        "a[__proto__]=1",
        "__proto__=1",
      ]) {
        let error: unknown;
        try {
          // eslint-disable-next-line no-await-in-loop
          await buildFields([{ raw: false, input }], readers());
        } catch (error_) {
          error = error_;
        }

        expect(error).to.be.instanceOf(MapiInputError);
      }

      expect(({} as Record<string, unknown>).admin).to.equal(undefined);
    });

    it("treats built-in property names as plain keys", async () => {
      const body = await buildFields(
        [
          { raw: true, input: "constructor[name]=x" },
          { raw: true, input: "toString[]=y" },
          { raw: true, input: "hasOwnProperty=z" },
        ],
        readers(),
      );

      expect(JSON.parse(JSON.stringify(body))).to.deep.equal({
        constructor: { name: "x" },
        toString: ["y"],
        hasOwnProperty: "z",
      });
    });

    it("rejects a field that conflicts with nested fields", async () => {
      let error: unknown;
      try {
        await buildFields(
          [
            { raw: true, input: "tag[a]=1" },
            { raw: true, input: "tag=2" },
          ],
          readers(),
        );
      } catch (error_) {
        error = error_;
      }

      expect(error).to.be.instanceOf(MapiInputError);
    });

    it("rejects nesting under a scalar", async () => {
      let error: unknown;
      try {
        await buildFields(
          [
            { raw: true, input: "tag=2" },
            { raw: true, input: "tag[a]=1" },
          ],
          readers(),
        );
      } catch (error_) {
        error = error_;
      }

      expect(error).to.be.instanceOf(MapiInputError);
    });
  });

  describe("fieldsToQuery", () => {
    it("flattens nested keys and arrays into bracket form", () => {
      expect(
        fieldsToQuery({
          active: true,
          a: { b: 1 },
          ids: ["x", "y", null],
          n: null,
        }),
      ).to.deep.equal({
        active: "true",
        "a[b]": "1",
        "ids[]": ["x", "y", ""],
        n: "",
      });
    });

    it("rejects objects inside arrays", () => {
      expect(() => fieldsToQuery({ a: [{ b: 1 }] })).to.throw(MapiInputError);
    });
  });

  describe("buildQueryString", () => {
    it("encodes and repeats keys", () => {
      expect(
        buildQueryString({ environment: "development", "ids[]": ["a", "b c"] }),
      ).to.equal("?environment=development&ids%5B%5D=a&ids%5B%5D=b+c");
      expect(buildQueryString({})).to.equal("");
    });
  });

  describe("parseHeaders", () => {
    it("parses Name: value", () => {
      expect(
        parseHeaders(["X-Request-Id: abc", "Accept:application/json"]),
      ).to.deep.equal({ "X-Request-Id": "abc", Accept: "application/json" });
    });

    for (const name of [
      "Authorization",
      "authorization",
      "Host",
      "X-Knock-Client-Id",
    ]) {
      it(`refuses to override ${name}`, () => {
        expect(() => parseHeaders([`${name}: x`])).to.throw(
          /can't be overridden/,
        );
      });
    }

    it("rejects malformed headers", () => {
      expect(() => parseHeaders(["no-colon"])).to.throw(/Name: value/);
      expect(() => parseHeaders(["Bad Name: x"])).to.throw(/Invalid header/);
    });
  });

  describe("resolveMethod", () => {
    it("defaults to GET, or POST with a body", () => {
      expect(resolveMethod(undefined, false)).to.equal("GET");
      expect(resolveMethod(undefined, true)).to.equal("POST");
    });

    it("upper-cases a given method, even with a body", () => {
      expect(resolveMethod("put", true)).to.equal("PUT");
      expect(resolveMethod("get", true)).to.equal("GET");
    });

    it("rejects unknown methods", () => {
      expect(() => resolveMethod("TRACE", false)).to.throw(/Invalid method/);
    });
  });

  describe("redactHeaders", () => {
    it("hides the token and drops empty headers", () => {
      expect(
        redactHeaders({
          Authorization: "Bearer secret",
          "x-knock-client-id": undefined,
          "User-Agent": "ua",
        }),
      ).to.deep.equal({ Authorization: "Bearer ***", "User-Agent": "ua" });
    });
  });

  describe("formatBody", () => {
    it("pretty-prints or compacts JSON, and passes strings through", () => {
      expect(formatBody({ a: 1 }, true)).to.equal('{\n  "a": 1\n}');
      expect(formatBody({ a: 1 }, false)).to.equal('{"a":1}');
      expect(formatBody("plain", true)).to.equal("plain");
      expect(formatBody(undefined, true)).to.equal("");
      expect(formatBody("", true)).to.equal("");
    });
  });

  describe("orderFieldInputs", () => {
    it("keeps the typed order across -F and -f", () => {
      const argv = [
        "/tags",
        "-f",
        "a[]=1",
        "--field",
        "a[]=2",
        "-Fa[]=3",
        "--raw-field=a[]=4",
        "-F=a[]=5",
      ];

      expect(
        orderFieldInputs(argv, ["a[]=2", "a[]=3", "a[]=5"], ["a[]=1", "a[]=4"]),
      ).to.deep.equal([
        { raw: true, input: "a[]=1" },
        { raw: false, input: "a[]=2" },
        { raw: false, input: "a[]=3" },
        { raw: true, input: "a[]=4" },
        { raw: false, input: "a[]=5" },
      ]);
    });

    it("falls back to -F then -f when argv doesn't match", () => {
      expect(orderFieldInputs([], ["x=1"], ["y=2"])).to.deep.equal([
        { raw: false, input: "x=1" },
        { raw: true, input: "y=2" },
      ]);
    });
  });
});
