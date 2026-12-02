import { expect } from "@oclif/test";

import {
  buildQueryString,
  formatBody,
  mapiBaseUrl,
  MapiInputError,
  resolveMapiPath,
  resolveMethod,
  splitKeyValue,
} from "@/lib/helpers/mapi";

const ORIGIN = "https://control.knock.app";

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

  describe("buildQueryString", () => {
    it("encodes and repeats keys", () => {
      expect(
        buildQueryString({ environment: "development", "ids[]": ["a", "b c"] }),
      ).to.equal("?environment=development&ids%5B%5D=a&ids%5B%5D=b+c");
      expect(buildQueryString({})).to.equal("");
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

  describe("formatBody", () => {
    it("pretty-prints or compacts JSON, and passes strings through", () => {
      expect(formatBody({ a: 1 }, true)).to.equal('{\n  "a": 1\n}');
      expect(formatBody({ a: 1 }, false)).to.equal('{"a":1}');
      expect(formatBody("plain", true)).to.equal("plain");
      expect(formatBody(undefined, true)).to.equal("");
      expect(formatBody("", true)).to.equal("");
    });
  });
});
