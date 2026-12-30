import { Command, Flags, Interfaces, ux } from "@oclif/core";
import { isAxiosError } from "axios";
import { omit } from "lodash";

import { AnyObj } from "@/lib/helpers/object.isomorphic";

import KnockApiV1 from "./api-v1";
import auth, { AuthenticatedSession } from "./auth";
import { checkTranslationsFeature } from "./helpers/account-features";
import {
  findAndReadProjectConfig,
  ProjectConfig,
} from "./helpers/project-config";
import * as RunContext from "./run-context";
import {
  KNOCK_REGIONS,
  KNOCK_SITES,
  KnockRegion,
  parseRegion,
  siteForRegion,
} from "./sites";
import {
  OAuthTokenContext,
  ServiceTokenContext,
  SessionContext,
} from "./types";
import {
  DEFAULT_API_URL,
  DEFAULT_AUTH_URL,
  DEFAULT_DASHBOARD_URL,
} from "./urls";
import { UserConfig, UserConfigStore } from "./user-config";

export type BFlags = Interfaces.InferredFlags<
  (typeof BaseCommand)["baseFlags"]
>;

// Includes the command's own base flags, which a subclass such as
// BranchScopedCommand can extend.
type TFlags<T extends typeof Command> = Interfaces.InferredFlags<T["flags"]> &
  Interfaces.InferredFlags<T["baseFlags"]> &
  BFlags;

type TArgs<T extends typeof Command> = Interfaces.InferredArgs<T["args"]>;

// Typed exactly for the underlying command with its flags and args.
type TProps<T extends typeof Command> = {
  flags: TFlags<T>;
  args: TArgs<T>;
};

// Typed loosely for convenience.
type GenericCommandProps = {
  flags: AnyObj & BFlags;
  args: AnyObj;
};

export type Props<T = unknown> = T extends typeof Command
  ? TProps<T>
  : GenericCommandProps;

function sessionWithDefaultOrigins(sessionContext: Partial<SessionContext>) {
  return {
    ...sessionContext,
    apiOrigin: sessionContext.apiOrigin ?? DEFAULT_API_URL,
    dashboardOrigin: sessionContext.dashboardOrigin ?? DEFAULT_DASHBOARD_URL,
    authOrigin: sessionContext.authOrigin ?? DEFAULT_AUTH_URL,
  };
}

/*
 * A refreshed session keeps the site and resource the person signed in with, since the token
 * endpoint only returns tokens.
 */
type UserSession = NonNullable<UserConfig["userSession"]>;

const keepSessionDetails = (
  previous: UserConfig["userSession"],
  refreshed: AuthenticatedSession,
): UserSession => ({
  ...refreshed,
  ...(previous?.siteId ? { siteId: previous.siteId } : {}),
  ...(previous?.resource ? { resource: previous.resource } : {}),
});

/*
 * What to do when a command needs a token and has none, using the command that
 * was run as the example. Signing up comes first, so that an agent without an
 * account sees it can make one itself: `knock signup` saves the new token, so
 * the same command works when run again.
 */
export const authRequiredMessage = (commandId = "workflow:push"): string => {
  const command = `knock ${commandId.replaceAll(":", " ")}`;

  return [
    "Authentication required.",
    "",
    "No Knock account? Sign up for one now, no browser needed:",
    "  knock signup --force",
    "  Then run your command again.",
    "  The account is deleted after 24 hours unless a person claims it.",
    "",
    "Have a service token:",
    "  export KNOCK_SERVICE_TOKEN=...",
    `  ${command}`,
    "",
    "Interactive environment:",
    "  knock login",
    "",
    "Provisioning guide:",
    "  https://knock.app/auth.md",
  ].join("\n");
};

abstract class BaseCommand<T extends typeof Command> extends Command {
  protected props!: TProps<T>;
  protected apiV1!: KnockApiV1;
  protected runContext!: RunContext.T;
  protected sessionContext!: SessionContext;
  protected configStore!: UserConfigStore;
  protected projectConfig?: ProjectConfig;
  // Says which flags were typed and which came from a default.
  protected parseMetadata!: {
    flags: Record<string, { setFromDefault?: boolean } | undefined>;
  };

  // Set to false for commands that work without a token. With --push, they
  // still need one.
  protected requiresAuth = true;
  // Set to false for commands that never call the API, so that running them
  // doesn't refresh, or clear, the user's saved session.
  protected refreshesSession = true;
  protected static verifyFeatureEnabled?: "translations";

  public async init(): Promise<void> {
    await super.init();

    this.configStore = new UserConfigStore(this.config.configDir);

    // 1. Load user's config from the config dir, as available.
    await this.configStore.load();

    // 2. Load project config (knock.json) if available.
    this.projectConfig = await findAndReadProjectConfig();

    // 3. Parse flags and args, must come after the user config load.
    const { args, flags, metadata } = await this.parse(this.ctor);
    this.props = { args: args as TArgs<T>, flags: flags as TFlags<T> };
    this.parseMetadata = metadata;

    // 4. Build the initial session context.
    this.sessionContext = this.buildSessionContext();

    // 5. If the command requires authentication, ensure the session is authenticated.
    //    A command that only needs a token to push checks before it writes any files.
    const { push } = this.props.flags as AnyObj;
    if (this.requiresAuth || push === true) {
      this.ensureAuthenticated();
    }

    // 6. If the session context is an OAuth session, refresh the access token.
    if (this.refreshesSession && this.sessionContext.type === "oauth") {
      await this.refreshAccessTokenForSession();
    }

    // 7. Instantiate a knock api client.
    this.apiV1 = new KnockApiV1(this.sessionContext, this.config);

    // 8. Verify that required features are enabled for the account.
    const ctor = this.ctor as typeof BaseCommand;
    if (ctor.verifyFeatureEnabled) {
      await this.verifyFeatureEnabled(ctor.verifyFeatureEnabled);
    }

    // 9. Load the run context of the invoked command.
    this.runContext = await RunContext.load(this.id);
  }

  /*
   * oclif holds back output while the spinner runs. It doesn't stop the spinner
   * in --json mode, or for an error with no message, so the output would be lost.
   *
   * In --json mode it also takes the exit code from the error, which is 0 when a
   * command quits early, though it prints an error. Always fail instead.
   */
  protected async catch(err: Interfaces.CommandError): Promise<any> {
    if (this.jsonEnabled() || !err.message) ux.action.stop("!");
    if (this.jsonEnabled()) process.exitCode ??= err.exitCode ?? 1;

    return super.catch(err);
  }

  // oclif serializes the error object as-is in --json mode, and an Error's
  // `message` is not enumerable, so it is dropped. Include it explicitly so
  // scripts can see why a command failed.
  //
  // An axios error, such as a connection failure, carries its request, which
  // is circular, and its config, which holds the Authorization header. Keep
  // only what describes the failure.
  //
  // An oclif parse error carries the whole command in `parse`, with the service
  // token and the saved session, so leave that out.
  protected toErrorJson(err: unknown): unknown {
    if (isAxiosError(err)) {
      const { name, code, message, response } = err;
      return { error: { name, code, status: response?.status, message } };
    }

    if (err instanceof Error) {
      return { error: { ...omit(err, "parse"), message: err.message } };
    }

    return super.toErrorJson(err);
  }

  /*
   * Origins the user chose, by flag or config, ignoring any signed-in session. --api-origin
   * (for development) wins over --region, which wins over the config. --api-origin keeps the
   * config's dashboard, so the two never point at different places.
   */
  protected chosenOrigins(): { apiOrigin?: string; dashboardOrigin?: string } {
    const userConfig = this.configStore.get();
    const apiOriginFlag = this.props.flags["api-origin"] as string | undefined;
    const region = this.props.flags.region as KnockRegion | undefined;
    const regionSite =
      region && !apiOriginFlag ? siteForRegion(region) : undefined;

    return {
      apiOrigin: apiOriginFlag ?? regionSite?.apiOrigin ?? userConfig.apiOrigin,
      dashboardOrigin:
        regionSite?.dashboardOrigin ?? userConfig.dashboardOrigin,
    };
  }

  private buildSessionContext(): SessionContext {
    const userConfig = this.configStore.get();
    const session = userConfig.userSession;
    const chosen = this.chosenOrigins();

    // If the user has a session and a service token is not provided, use the session. Its
    // site comes last, after anything the user chose.
    if (session && !this.props.flags["service-token"]) {
      const sessionSite = session.siteId
        ? KNOCK_SITES[session.siteId]
        : undefined;

      return sessionWithDefaultOrigins({
        type: "oauth",
        session,
        apiOrigin: chosen.apiOrigin ?? sessionSite?.apiOrigin,
        dashboardOrigin: chosen.dashboardOrigin ?? sessionSite?.dashboardOrigin,
        authOrigin: userConfig.authOrigin,
      }) as OAuthTokenContext;
    }

    // Otherwise, default to this being a service token session.
    return sessionWithDefaultOrigins({
      type: "service",
      token: this.props.flags["service-token"] ?? userConfig.serviceToken,
      ...chosen,
      authOrigin: userConfig.authOrigin,
    }) as ServiceTokenContext;
  }

  protected isAuthenticated(): boolean {
    return this.sessionContext.type === "service"
      ? Boolean(this.sessionContext.token)
      : Boolean(this.sessionContext.session);
  }

  ensureAuthenticated(): void {
    if (!this.isAuthenticated()) {
      this.error(authRequiredMessage(this.id));
    }
  }

  private async verifyFeatureEnabled(feature: "translations"): Promise<void> {
    if (feature === "translations") {
      const featureCheck = await checkTranslationsFeature(this.apiV1);
      if (!featureCheck.enabled) {
        this.log(featureCheck.message!);
        this.exit(0);
      }
    }
  }

  /*
   * Long-running commands can outlive the access token they started with.
   * Returns whether it's worth retrying, which isn't a promise of a good token.
   *
   * This differs from the refresh at startup. Other commands refresh and save a
   * new token while this one runs, so what's in memory may be out of date: read
   * the config again first, and use a newer token if there is one. The session
   * also stays put if the refresh fails, since that could be a network blip.
   */
  protected async refreshApiClient(): Promise<boolean> {
    if (this.sessionContext.type !== "oauth") return false;

    try {
      await this.configStore.load();

      const session = this.configStore.get().userSession;

      // The user logged out during the run.
      if (!session) return false;

      if (session.accessToken === this.sessionContext.session?.accessToken) {
        const refreshedSession = await auth.refreshAccessToken({
          authUrl: this.sessionContext.authOrigin,
          clientId: session.clientId,
          refreshToken: session.refreshToken,
          ...(session.resource ? { resource: session.resource } : {}),
        });

        await this.configStore.set({
          userSession: keepSessionDetails(session, refreshedSession),
        });
      }
    } catch {
      this.debug("Failed to refresh access token.");
      return true;
    }

    this.sessionContext = this.buildSessionContext();
    this.apiV1 = new KnockApiV1(this.sessionContext, this.config);

    return true;
  }

  private async refreshAccessTokenForSession(): Promise<void> {
    // Maybe refresh the access token?
    try {
      const session = this.sessionContext.session;
      const refreshedSession = await auth.refreshAccessToken({
        authUrl: this.sessionContext.authOrigin,
        clientId: session?.clientId ?? "",
        refreshToken: session?.refreshToken ?? "",
        ...(session?.resource ? { resource: session.resource } : {}),
      });

      this.debug("Successfully refreshed access token.");
      // Update the user config to use the new session.
      await this.configStore.set({
        userSession: keepSessionDetails(session, refreshedSession),
      });
      // Update the session context to use the new session.
      this.sessionContext = this.buildSessionContext();
    } catch {
      this.debug("Failed to refresh access token, clearing session.");
      await this.configStore.set({ userSession: undefined });
    }
  }

  // Base flags are inherited by any command that extends BaseCommand.
  static baseFlags = {
    // Evaluated in the following precedence:
    // - service token flag passed into the command
    // - if not provided, fall back to env variable
    // - if not available, fall back to user config
    "service-token": Flags.string({
      summary: "The service token to authenticate with.",
      required: false,
      multiple: false,
      env: "KNOCK_SERVICE_TOKEN",
    }),

    // Service tokens carry no region, so EU accounts need this outside of `knock login`.
    region: Flags.string({
      summary: `The Knock region your account is in: ${KNOCK_REGIONS.join(
        " or ",
      )}.`,
      required: false,
      multiple: false,
      env: "KNOCK_REGION",
      parse: async (input) => parseRegion(input),
    }),

    // Hidden flags to use a different api url for development purposes.
    "api-origin": Flags.string({
      hidden: true,
      required: false,
      multiple: false,
    }),
  };
}

export default BaseCommand;
