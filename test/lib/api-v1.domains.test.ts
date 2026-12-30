import { Config } from "@oclif/core";
import nock from "nock";

import { factory } from "@/../test/support";
import KnockApiV1 from "@/lib/api-v1";

import { expect } from "../support/oclif-test";

const dummyConfig = new Config({ root: "/path/to/bin" });
const API_ORIGIN = "https://api.knock.app";

describe("lib/api-v1 domains", () => {
  const apiV1 = new KnockApiV1(factory.sessionContext(), dummyConfig);

  beforeEach(() => {
    nock.disableNetConnect();
  });

  afterEach(() => {
    nock.cleanAll();
    nock.enableNetConnect();
  });

  it("GETs /v1/domains with the filters and no environment", async () => {
    const scope = nock(API_ORIGIN)
      .get("/v1/domains")
      .query({ type: "tracking_link", limit: 5 })
      .reply(200, { entries: [], page_info: {} });

    await apiV1.listDomains(
      factory.props({
        flags: { environment: "staging", type: "tracking_link", limit: 5 },
      }),
    );

    expect(scope.isDone()).to.equal(true);
  });

  it("GETs /v1/domains/:hostname with the hostname encoded", async () => {
    const scope = nock(API_ORIGIN)
      .get("/v1/domains/a%2Fb%3Fx.example.com")
      .reply(200, { domain: "a/b?x.example.com" });

    const resp = await apiV1.getDomain(
      factory.props({ args: { hostname: "a/b?x.example.com" } }),
    );

    expect(scope.isDone()).to.equal(true);
    expect(resp.data.domain).to.equal("a/b?x.example.com");
  });

  it("PUTs the domain wrapped under domain", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/domains/links.example.com", {
        domain: { type: "tracking_link", link_types: ["longlink"] },
      })
      .reply(200, { domain: { domain: "links.example.com" } });

    const resp = await apiV1.upsertDomain("links.example.com", {
      type: "tracking_link",
      link_types: ["longlink"],
    });

    expect(scope.isDone()).to.equal(true);
    expect(resp.data.domain.domain).to.equal("links.example.com");
  });

  it("PUTs /v1/domains/:hostname/verify", async () => {
    const scope = nock(API_ORIGIN)
      .put("/v1/domains/links.example.com/verify")
      .reply(200, { domain: { domain: "links.example.com" } });

    const resp = await apiV1.verifyDomain("links.example.com");

    expect(scope.isDone()).to.equal(true);
    expect(resp.data.domain.domain).to.equal("links.example.com");
  });

  it("DELETEs /v1/domains/:hostname", async () => {
    const scope = nock(API_ORIGIN)
      .delete("/v1/domains/links.example.com")
      .reply(204);

    const resp = await apiV1.deleteDomain("links.example.com");

    expect(scope.isDone()).to.equal(true);
    expect(resp.status).to.equal(204);
  });
});
