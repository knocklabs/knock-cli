import { Auth, type AuthVerifyResponse } from "@knocklabs/mgmt/resources/auth";
import * as sinon from "sinon";

import { factory } from "@/../test/support";
import auth from "@/lib/auth";
import { DEFAULT_AUTH_URL } from "@/lib/urls";
import { UserConfigStore } from "@/lib/user-config";

import { expect, test } from "../support/oclif-test";

const mockAuthenticatedSession = factory.authenticatedSession();

describe("commands/whoami", () => {
  const serviceTokenData: AuthVerifyResponse = {
    type: "service_token",
    account_name: "Collab.io",
    account_slug: "collab-io",
    service_token_name: "My cool token",
    user_id: null,
  };

  const userData: AuthVerifyResponse & {
    user_name: string;
    user_email: string;
  } = {
    type: "oauth_context",
    account_name: "Collab.io",
    account_slug: "collab-io",
    service_token_name: null,
    user_id: "123",
    user_name: "Jane Doe",
    user_email: "jane@collab.io",
  };

  describe("given a valid service token via flag", () => {
    test
      .stub(Auth.prototype, "verify", (stub) => stub.resolves(serviceTokenData))
      .stdout()
      .command(["whoami", "--service-token", "valid-token"])
      .it("runs the command to make a whoami request", (ctx) => {
        expect(ctx.stdout).to.contain("Account name: Collab.io");
        expect(ctx.stdout).to.contain("Service token name: My cool token");
      });
  });

  describe("given a valid service token via env var", () => {
    test
      .env({ KNOCK_SERVICE_TOKEN: "valid-token" })
      .stub(Auth.prototype, "verify", (stub) => stub.resolves(serviceTokenData))
      .stdout()
      .command(["whoami"])
      .it("runs the command to make a whoami request", (ctx) => {
        expect(ctx.stdout).to.contain("Account name: Collab.io");
        expect(ctx.stdout).to.contain("Service token name: My cool token");
      });
  });

  describe("given a valid service token via user config", () => {
    test
      .stub(UserConfigStore.prototype, "get", (stub) =>
        stub.returns({ serviceToken: "valid-token" }),
      )
      .stub(Auth.prototype, "verify", (stub) => stub.resolves(serviceTokenData))
      .stdout()
      .command(["whoami"])
      .it("runs the command to make a whoami request", (ctx) => {
        expect(ctx.stdout).to.contain("Account name: Collab.io");
        expect(ctx.stdout).to.contain("Service token name: My cool token");
      });
  });

  describe("given a valid user session via user config", () => {
    test
      .stub(UserConfigStore.prototype, "get", (stub) =>
        stub.returns({ userSession: mockAuthenticatedSession }),
      )
      .stub(Auth.prototype, "verify", (stub) => stub.resolves(userData))
      .stub(auth, "refreshAccessToken", (stub) =>
        stub.resolves(mockAuthenticatedSession),
      )
      .stdout()
      .command(["whoami"])
      .it("runs the command to make a whoami request", (ctx) => {
        expect(ctx.stdout).to.contain("Account name: Collab.io");
        expect(ctx.stdout).to.contain("User ID: 123");
        expect(ctx.stdout).to.contain("User name: Jane Doe");
        expect(ctx.stdout).to.contain("User email: jane@collab.io");
      });

    test
      .stub(UserConfigStore.prototype, "get", (stub) =>
        stub.returns({ userSession: mockAuthenticatedSession }),
      )
      .stub(UserConfigStore.prototype, "set", (stub) => stub.resolves())
      .stub(Auth.prototype, "verify", (stub) => stub.resolves(userData))
      .stub(auth, "refreshAccessToken", (stub) =>
        stub.resolves({
          ...mockAuthenticatedSession,
          accessToken: "new-access-token",
        }),
      )
      .stdout()
      .command(["whoami"])
      .it(
        "calls the refreshAccessTokenForSession and sets the user session",
        (ctx) => {
          sinon.assert.calledWith(UserConfigStore.prototype.set as any, {
            userSession: {
              ...mockAuthenticatedSession,
              accessToken: "new-access-token",
            },
          });

          sinon.assert.calledWith(auth.refreshAccessToken as any, {
            authUrl: DEFAULT_AUTH_URL,
            clientId: mockAuthenticatedSession.clientId,
            refreshToken: mockAuthenticatedSession.refreshToken,
          });

          expect(ctx.stdout).to.contain("Account name: Collab.io");
          expect(ctx.stdout).to.contain("User ID: 123");
          expect(ctx.stdout).to.contain("User name: Jane Doe");
          expect(ctx.stdout).to.contain("User email: jane@collab.io");
        },
      );

    test
      .stub(UserConfigStore.prototype, "get", (stub) =>
        stub.returns({ userSession: mockAuthenticatedSession }),
      )
      .stub(UserConfigStore.prototype, "set", (stub) => stub.resolves())
      .stub(Auth.prototype, "verify", (stub) => stub.resolves(userData))
      .stub(auth, "refreshAccessToken", (stub) =>
        stub.rejects(new Error("Failed to refresh access token")),
      )
      .stdout()
      .command(["whoami"])
      .it(
        "when the refreshAccessToken fails, it clears the user session",
        () => {
          sinon.assert.calledWith(UserConfigStore.prototype.set as any, {
            userSession: undefined,
          });

          sinon.assert.calledWith(auth.refreshAccessToken as any, {
            authUrl: DEFAULT_AUTH_URL,
            clientId: mockAuthenticatedSession.clientId,
            refreshToken: mockAuthenticatedSession.refreshToken,
          });
        },
      );
  });

  describe("given a user session with a site and a resource", () => {
    const session = {
      ...mockAuthenticatedSession,
      siteId: "eu1",
      resource: "https://control.knock.app",
    };

    test
      .stub(UserConfigStore.prototype, "get", (stub) =>
        stub.returns({ userSession: session }),
      )
      .stub(UserConfigStore.prototype, "set", (stub) => stub.resolves())
      .stub(Auth.prototype, "verify", (stub) => stub.resolves(userData))
      .stub(auth, "refreshAccessToken", (stub) =>
        stub.resolves({
          ...mockAuthenticatedSession,
          accessToken: "new-access-token",
        }),
      )
      .stdout()
      .command(["whoami"])
      .it("repeats the resource and keeps the site when refreshing", () => {
        sinon.assert.calledWith(auth.refreshAccessToken as any, {
          authUrl: DEFAULT_AUTH_URL,
          clientId: session.clientId,
          refreshToken: session.refreshToken,
          resource: "https://control.knock.app",
        });

        sinon.assert.calledWith(UserConfigStore.prototype.set as any, {
          userSession: {
            ...mockAuthenticatedSession,
            accessToken: "new-access-token",
            siteId: "eu1",
            resource: "https://control.knock.app",
          },
        });
      });
  });

  describe("given no service token flag", () => {
    test.command(["whoami"]).exit(2).it("exits with status 2");
  });
  describe("given a region", () => {
    let baseURL: string | undefined;

    beforeEach(() => {
      baseURL = undefined;
    });

    test
      .stub(Auth.prototype, "verify", (stub) =>
        stub.callsFake(function (this: any) {
          baseURL = this._client.baseURL;
          return Promise.resolve(serviceTokenData);
        }),
      )
      .stdout()
      .command(["whoami", "--service-token", "valid-token", "--region", "eu"])
      .it("calls that region's control", () => {
        expect(baseURL).to.equal("https://control.eu.knock.app");
      });

    test
      .env({ KNOCK_REGION: "eu" })
      .stub(Auth.prototype, "verify", (stub) =>
        stub.callsFake(function (this: any) {
          baseURL = this._client.baseURL;
          return Promise.resolve(serviceTokenData);
        }),
      )
      .stdout()
      .command(["whoami", "--service-token", "valid-token"])
      .it("reads the region from KNOCK_REGION", () => {
        expect(baseURL).to.equal("https://control.eu.knock.app");
      });
  });
});
