// This file is the Knock API client. It is allowed to be long.
// Add resource methods on ApiV1 instead of splitting them out to satisfy a line limit.

import type { Readable } from "node:stream";

import KnockMgmt from "@knocklabs/mgmt";
import type { Branch } from "@knocklabs/mgmt/resources/branches";
import { Channel } from "@knocklabs/mgmt/resources/channels";
import type { Commit, PromoteGroup } from "@knocklabs/mgmt/resources/commits";
import { Environment } from "@knocklabs/mgmt/resources/environments";
import { MessageTypeListParams } from "@knocklabs/mgmt/resources/message-types";
import { Config } from "@oclif/core";
import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";

import {
  type ArchiveAssetResp,
  type Asset,
  type AssetMimeType,
  type AssetUpload,
  putAssetBytes,
} from "@/lib/assets";
import { Props } from "@/lib/base-command";
import {
  AGENT_READ_TIMEOUT_MS,
  type AgentEvent,
} from "@/lib/helpers/agent-session";
import { InputError } from "@/lib/helpers/error";
import { ProofOfWorkSolution } from "@/lib/helpers/headless-account";
import {
  buildQueryString,
  type HttpMethod,
  mapiBaseUrl,
  type QueryParams,
} from "@/lib/helpers/mapi";
import { AnyObj, prune } from "@/lib/helpers/object.isomorphic";
import { PaginatedResp, toPageParams } from "@/lib/helpers/page";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import * as ApiKey from "@/lib/marshal/api-key";
import * as Audience from "@/lib/marshal/audience";
import * as Broadcast from "@/lib/marshal/broadcast";
import * as Domain from "@/lib/marshal/domain";
import * as EmailLayout from "@/lib/marshal/email-layout";
import * as Guide from "@/lib/marshal/guide";
import * as GuideGroup from "@/lib/marshal/guide-group";
import * as MessageType from "@/lib/marshal/message-type";
import * as Partial from "@/lib/marshal/partial";
import * as ReusableRequest from "@/lib/marshal/reusable-request";
import * as Schema from "@/lib/marshal/schema";
import { MaybeWithAnnotation } from "@/lib/marshal/shared/types";
import * as SigningKey from "@/lib/marshal/signing-key";
import * as Source from "@/lib/marshal/source";
import * as Translation from "@/lib/marshal/translation";
import * as Variable from "@/lib/marshal/variable";
import * as WarehouseSync from "@/lib/marshal/warehouse-sync";
import * as Workflow from "@/lib/marshal/workflow";

import { SessionContext } from "./types";

const API_VERSION = "v1";

const AGENT_START_TIMEOUT_MS = 30_000;
const AGENT_STOP_TIMEOUT_MS = 10_000;
const OPENAPI_SPEC_TIMEOUT_MS = 15_000;

/**
 * KnockMgmt client requires a service token, but we set the Authorization
 * request header directly, so use a placeholder when service token is not
 * provided.
 */
const PLACEHOLDER_SERVICE_TOKEN = "placeholder-service-token";

/*
 * API v1 client
 */
export default class ApiV1 {
  client!: AxiosInstance;
  public mgmtClient: KnockMgmt;
  private apiOrigin: string;
  private userAgent: string;

  constructor(sessionContext: SessionContext, config: Config) {
    const baseURL = sessionContext.apiOrigin;
    this.apiOrigin = baseURL;
    this.userAgent = `${config.userAgent}`;
    const token = this.getToken(sessionContext);

    const headers = {
      // Used to authenticate the request to the API.
      Authorization: `Bearer ${token}`,
      // Used in conjunction with the JWT access token, to allow the OAuth server to
      // verify the client ID of the OAuth client that issued the access token.
      "x-knock-client-id": sessionContext.session?.clientId ?? undefined,
      "User-Agent": `${config.userAgent}`,
    };

    this.client = axios.create({
      baseURL,
      headers,
      // Don't reject the promise based on a response status code.
      validateStatus: null,
    });

    // This should eventually replace the Axios client
    this.mgmtClient = new KnockMgmt({
      serviceToken: sessionContext.token || PLACEHOLDER_SERVICE_TOKEN,
      baseURL,
      defaultHeaders: headers,
    });
  }

  private getToken(sessionContext: SessionContext): string | undefined {
    return sessionContext.session
      ? sessionContext.session.accessToken
      : sessionContext.token;
  }

  async whoami(): Promise<AxiosResponse<WhoamiResp>> {
    return this.get("/whoami");
  }

  // By resources: Workflows

  async listWorkflows<A extends MaybeWithAnnotation>({
    flags,
  }: Props): Promise<AxiosResponse<ListWorkflowResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      ...toPageParams(flags),
    });

    return this.get("/workflows", { params });
  }

  async getWorkflow<A extends MaybeWithAnnotation>({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetWorkflowResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
    });

    return this.get(
      `/workflows/${encodeURIComponent(String(args.workflowKey))}`,
      { params },
    );
  }

  async upsertWorkflow<A extends MaybeWithAnnotation>(
    { flags }: Props,
    workflow: Workflow.WorkflowInput,
  ): Promise<AxiosResponse<UpsertWorkflowResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      commit: flags.commit,
      commit_message: flags["commit-message"],
      allow_empty: flags["allow-empty"],
      force: flags.force,
    });
    const data = { workflow };

    return this.put(`/workflows/${encodeURIComponent(workflow.key)}`, data, {
      params,
    });
  }

  async validateWorkflow(
    { flags }: Props,
    workflow: Workflow.WorkflowInput,
  ): Promise<AxiosResponse<ValidateWorkflowResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = { workflow };

    return this.put(
      `/workflows/${encodeURIComponent(workflow.key)}/validate`,
      data,
      {
        params,
      },
    );
  }

  async activateWorkflow({
    args,
    flags,
  }: Props): Promise<AxiosResponse<ActivateWorkflowResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      status: flags.status,
    });

    return this.put(
      `/workflows/${encodeURIComponent(String(args.workflowKey))}/activate`,
      {},
      { params },
    );
  }

  async runWorkflow({
    args,
    flags,
  }: Props): Promise<AxiosResponse<RehearseWorkflowResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const settings = prune({
      sandbox_mode: flags["sandbox-mode"],
      skip_delay: flags["skip-delay"],
    });
    const data = prune({
      recipients: flags.recipients,
      tenant: flags.tenant,
      data: flags.data,
      actor: flags.actor,
      cancellation_key: flags["cancellation-key"],
      step_id: flags["step-id"],
      ...(Object.keys(settings).length > 0 ? { settings } : {}),
    });
    return this.put(
      `/workflows/${encodeURIComponent(String(args.workflowKey))}/run`,
      data,
      { params },
    );
  }

  async archiveWorkflow({
    args,
    flags,
  }: Props): Promise<AxiosResponse<ArchiveWorkflowResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.delete(
      `/workflows/${encodeURIComponent(String(args.workflowKey))}`,
      { params },
    );
  }

  async unarchiveWorkflow({
    args,
    flags,
  }: Props): Promise<AxiosResponse<UnarchiveWorkflowResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.put(
      `/workflows/${encodeURIComponent(String(args.workflowKey))}/unarchive`,
      {},
      { params },
    );
  }

  async discardWorkflow({
    args,
    flags,
  }: Props): Promise<AxiosResponse<DiscardWorkflowResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.put(
      `/workflows/${encodeURIComponent(String(args.workflowKey))}/discard`,
      {},
      { params },
    );
  }

  // By resources: Commits

  async listCommits({ flags }: Props): Promise<AxiosResponse<ListCommitResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      promoted: flags.promoted,
      resource_type: flags["resource-type"],
      resource_id: flags["resource-id"],
      promote_group_id: flags["promote-group-id"],
      promoted_from_environment: flags["promoted-from-environment"],
      since: flags.since,
      until: flags.until,
      ...toPageParams(flags),
    });

    return this.get("/commits", { params });
  }

  async commitAllChanges({
    flags,
  }: Props): Promise<AxiosResponse<CommitAllChangesResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      commit_message: flags["commit-message"],
      allow_empty: flags["allow-empty"],
      resource_type: flags["resource-type"],
      resource_id: flags["resource-id"],
    });

    return this.put(`/commits`, {}, { params });
  }

  async promoteAllChanges({
    flags,
  }: Props): Promise<AxiosResponse<PromoteAllChangesResp>> {
    const params = prune({
      to_environment: flags.to,
    });

    return this.put(`/commits/promote`, {}, { params });
  }

  async promoteOneChange({
    flags,
  }: Props): Promise<AxiosResponse<PromoteOneChangeResp>> {
    return this.put(`/commits/${flags.only}/promote`);
  }

  async revertCommit({
    args,
    flags,
  }: Props): Promise<AxiosResponse<RevertCommitResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.put(
      `/commits/${encodeURIComponent(String(args.id))}/revert`,
      {},
      { params },
    );
  }

  // By resources: Translations

  async listTranslations(
    { flags }: Props,
    filters: Partial<Translation.TranslationIdentifier> = {},
  ): Promise<AxiosResponse<ListTranslationResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      locale_code: filters.localeCode,
      namespace: filters.namespace,
      format: flags.format,
      ...toPageParams(flags),
    });

    return this.get("/translations", { params });
  }

  async getTranslation(
    { flags }: Props,
    translation: Translation.TranslationIdentifier,
  ): Promise<AxiosResponse<GetTranslationResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      namespace: translation.namespace,
      format: flags.format,
    });

    return this.get(`/translations/${translation.localeCode}`, { params });
  }

  async upsertTranslation(
    { flags }: Props,
    translation: Translation.TranslationInput,
  ): Promise<AxiosResponse<UpsertTranslationResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      commit: flags.commit,
      commit_message: flags["commit-message"],
      allow_empty: flags["allow-empty"],
      namespace: translation.namespace,
      force: flags.force,
    });

    return this.put(
      `/translations/${translation.locale_code}`,
      { translation },
      { params },
    );
  }

  async validateTranslation(
    { flags }: Props,
    translation: Translation.TranslationInput,
  ): Promise<AxiosResponse<ValidateTranslationResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      namespace: translation.namespace,
    });
    const data = { translation };

    return this.put(`/translations/${translation.locale_code}/validate`, data, {
      params,
    });
  }

  // By resources: Email layouts

  async listEmailLayouts<A extends MaybeWithAnnotation>({
    flags,
  }: Props): Promise<AxiosResponse<ListEmailLayoutResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      ...toPageParams(flags),
    });

    return this.get("/email_layouts", { params });
  }

  async getEmailLayout<A extends MaybeWithAnnotation>({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetEmailLayoutResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
    });

    return this.get(`/email_layouts/${args.emailLayoutKey}`, { params });
  }

  async upsertEmailLayout<A extends MaybeWithAnnotation>(
    { flags }: Props,
    layout: EmailLayout.EmailLayoutInput,
  ): Promise<AxiosResponse<UpsertEmailLayoutResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      commit: flags.commit,
      commit_message: flags["commit-message"],
      allow_empty: flags["allow-empty"],
      force: flags.force,
    });
    const data = { email_layout: layout };

    return this.put(`/email_layouts/${layout.key}`, data, { params });
  }

  async validateEmailLayout(
    { flags }: Props,
    layout: EmailLayout.EmailLayoutInput,
  ): Promise<AxiosResponse<ValidateEmailLayoutResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = { email_layout: layout };

    return this.put(`/email_layouts/${layout.key}/validate`, data, {
      params,
    });
  }

  // By resources: Partials

  async listPartials<A extends MaybeWithAnnotation>({
    flags,
  }: Props): Promise<AxiosResponse<ListPartialResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      annotate: flags.annotate,
      ...toPageParams(flags),
    });

    return this.get("/partials", { params });
  }

  async getPartial<A extends MaybeWithAnnotation>({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetPartialResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
    });

    return this.get(`/partials/${args.partialKey}`, { params });
  }

  async upsertPartial<A extends MaybeWithAnnotation>(
    { flags }: Props,
    partial: Partial.PartialInput,
  ): Promise<AxiosResponse<UpsertPartialResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      commit: flags.commit,
      commit_message: flags["commit-message"],
      allow_empty: flags["allow-empty"],
      force: flags.force,
    });
    const data = { partial };

    return this.put(`/partials/${partial.key}`, data, { params });
  }

  async validatePartial(
    { flags }: Props,
    partial: Partial.PartialInput,
  ): Promise<AxiosResponse<ValidatePartialResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = { partial };

    return this.put(`/partials/${partial.key}/validate`, data, {
      params,
    });
  }

  async archivePartial({
    args,
    flags,
  }: Props): Promise<AxiosResponse<ArchivePartialResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.delete(
      `/partials/${encodeURIComponent(String(args.partialKey))}`,
      { params },
    );
  }

  async unarchivePartial({
    args,
    flags,
  }: Props): Promise<AxiosResponse<UnarchivePartialResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.put(
      `/partials/${encodeURIComponent(String(args.partialKey))}/unarchive`,
      {},
      { params },
    );
  }

  async discardPartial({
    args,
    flags,
  }: Props): Promise<AxiosResponse<DiscardPartialResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.put(
      `/partials/${encodeURIComponent(String(args.partialKey))}/discard`,
      {},
      { params },
    );
  }

  // By resources: Message types

  async listMessageTypes<A extends MaybeWithAnnotation>({
    flags,
  }: Props): Promise<AxiosResponse<ListMessageTypeResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      annotate: flags.annotate,
      ...toPageParams(flags),
    });

    return this.get("/message_types", { params });
  }

  async listAllMessageTypes(
    params?: MessageTypeListParams,
  ): Promise<MessageType.MessageTypeData[]> {
    const messageTypes: MessageType.MessageTypeData[] = [];
    const query = params
      ? (prune(params as unknown as AnyObj) as MessageTypeListParams)
      : null;
    const messageTypesPage = query
      ? this.mgmtClient.messageTypes.list(query)
      : this.mgmtClient.messageTypes.list();

    for await (const messageType of messageTypesPage) {
      messageTypes.push(messageType as MessageType.MessageTypeData);
    }

    return messageTypes;
  }

  async getMessageType<A extends MaybeWithAnnotation>({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetMessageTypeResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
    });

    return this.get(`/message_types/${args.messageTypeKey}`, { params });
  }

  async upsertMessageType<A extends MaybeWithAnnotation>(
    { flags }: Props,
    messageType: MessageType.MessageTypeInput,
  ): Promise<AxiosResponse<UpsertMessageTypeResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      commit: flags.commit,
      commit_message: flags["commit-message"],
      allow_empty: flags["allow-empty"],
      force: flags.force,
      preserve_semver: flags["preserve-semver"],
    });
    const data = { message_type: messageType };

    return this.put(`/message_types/${messageType.key}`, data, { params });
  }

  async validateMessageType(
    { flags }: Props,
    messageType: MessageType.MessageTypeInput,
  ): Promise<AxiosResponse<ValidateMessageTypeResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = { message_type: messageType };

    return this.put(`/message_types/${messageType.key}/validate`, data, {
      params,
    });
  }

  // By resources: Broadcasts

  async listBroadcasts<A extends MaybeWithAnnotation>({
    flags,
  }: Props): Promise<AxiosResponse<ListBroadcastResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      ...toPageParams(flags),
    });

    return this.get("/broadcasts", { params });
  }

  async getBroadcast<A extends MaybeWithAnnotation>({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetBroadcastResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
    });

    return this.get(
      `/broadcasts/${encodeURIComponent(String(args.broadcastKey))}`,
      { params },
    );
  }

  async upsertBroadcast<A extends MaybeWithAnnotation>(
    { flags }: Props,
    broadcast: Broadcast.BroadcastInput,
  ): Promise<AxiosResponse<UpsertBroadcastResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
    });
    const data = { broadcast };

    return this.put(`/broadcasts/${broadcast.key}`, data, { params });
  }

  async validateBroadcast(
    { flags }: Props,
    broadcast: Broadcast.BroadcastInput,
  ): Promise<AxiosResponse<ValidateBroadcastResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = { broadcast };

    return this.put(`/broadcasts/${broadcast.key}/validate`, data, {
      params,
    });
  }

  async sendBroadcast({
    args,
    flags,
  }: Props): Promise<AxiosResponse<SendBroadcastResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = prune({
      send_at: flags["send-at"],
    });

    return this.put(
      `/broadcasts/${encodeURIComponent(String(args.broadcastKey))}/send`,
      data,
      {
        params,
      },
    );
  }

  async runBroadcast({
    args,
    flags,
  }: Props): Promise<AxiosResponse<RunBroadcastResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const settings = prune({
      sandbox_mode: flags["sandbox-mode"],
      skip_delay: flags["skip-delay"],
    });
    const data = prune({
      recipient: { id: flags.recipient },
      tenant: flags.tenant,
      ...(Object.keys(settings).length > 0 ? { settings } : {}),
    });

    return this.put(
      `/broadcasts/${encodeURIComponent(String(args.broadcastKey))}/run`,
      data,
      { params },
    );
  }

  async cancelBroadcast({
    args,
    flags,
  }: Props): Promise<AxiosResponse<CancelBroadcastResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.put(
      `/broadcasts/${encodeURIComponent(String(args.broadcastKey))}/cancel`,
      {},
      { params },
    );
  }

  async archiveBroadcast({
    args,
    flags,
  }: Props): Promise<AxiosResponse<ArchiveBroadcastResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.delete(
      `/broadcasts/${encodeURIComponent(String(args.broadcastKey))}`,
      { params },
    );
  }

  async unarchiveBroadcast({
    args,
    flags,
  }: Props): Promise<AxiosResponse<UnarchiveBroadcastResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.put(
      `/broadcasts/${encodeURIComponent(String(args.broadcastKey))}/unarchive`,
      {},
      { params },
    );
  }

  // By resources: Guides

  async listGuides<A extends MaybeWithAnnotation>({
    flags,
  }: Props): Promise<AxiosResponse<ListGuideResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      include_json_schema: flags["include-json-schema"],
      ...toPageParams(flags),
    });

    return this.get("/guides", { params });
  }

  async getGuide<A extends MaybeWithAnnotation>({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetGuideResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
    });

    return this.get(`/guides/${args.guideKey}`, { params });
  }

  // By resources: Guide groups

  async listGuideGroups({
    flags,
  }: Props): Promise<AxiosResponse<ListGuideGroupResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.get("/guide_groups", { params });
  }

  async getGuideGroup({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetGuideGroupResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.get(
      `/guide_groups/${encodeURIComponent(String(args.guideGroupKey))}`,
      { params },
    );
  }

  async updateGuideGroup(
    { flags }: Props,
    guideGroupKey: string,
    guideGroup: GuideGroup.GuideGroupInput,
  ): Promise<AxiosResponse<UpdateGuideGroupResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = { guide_group: guideGroup };

    return this.put(
      `/guide_groups/${encodeURIComponent(guideGroupKey)}`,
      data,
      { params },
    );
  }

  async listSources<A extends MaybeWithAnnotation>({
    flags,
  }: Props): Promise<AxiosResponse<ListSourceResp<A>>> {
    const params = prune({
      environment: flags.environment,
      annotate: flags.annotate,
      ...toPageParams(flags),
    });

    return this.get("/sources", { params });
  }

  async getSource<A extends MaybeWithAnnotation>({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetSourceResp<A>>> {
    const params = prune({
      environment: flags.environment,
      annotate: flags.annotate,
    });

    return this.get(`/sources/${args.sourceKey}`, { params });
  }

  async listVariables(
    query: ListVariablesParams = {},
  ): Promise<AxiosResponse<ListVariableResp>> {
    const params = prune({ ...query });

    return this.get("/variables", { params });
  }

  async getVariable(key: string): Promise<AxiosResponse<Variable.Variable>> {
    return this.get(`/variables/${encodeURIComponent(key)}`);
  }

  async upsertVariable(
    key: string,
    body: Variable.VariableRequest,
  ): Promise<AxiosResponse<Variable.Variable>> {
    return this.put(`/variables/${encodeURIComponent(key)}`, body);
  }

  async deleteVariable(
    key: string,
    environment?: string,
  ): Promise<AxiosResponse<void>> {
    const params = prune({ environment });

    return this.delete(`/variables/${encodeURIComponent(key)}`, { params });
  }

  // By resources: API keys

  async listApiKeys({ flags }: Props): Promise<AxiosResponse<ListApiKeyResp>> {
    const params = prune({
      environment: flags.environment,
      type: flags.type,
      ...toPageParams(flags),
    });

    return this.get("/api_keys", { params });
  }

  async createApiKey({
    flags,
  }: Props): Promise<AxiosResponse<ApiKey.CreatedApiKeyData>> {
    const params = prune({ environment: flags.environment });
    const data = { name: flags.name, type: flags.type };

    return this.post("/api_keys", data, { params });
  }

  async revokeApiKey({ args, flags }: Props): Promise<AxiosResponse<void>> {
    const params = prune({ environment: flags.environment });

    return this.delete(`/api_keys/${encodeURIComponent(String(args.id))}`, {
      params,
    });
  }

  // By resources: Signing keys

  async listSigningKeys({
    flags,
  }: Props): Promise<AxiosResponse<ListSigningKeyResp>> {
    const params = prune({
      environment: flags.environment,
      ...toPageParams(flags),
    });

    return this.get("/signing_keys", { params });
  }

  // Replaces the environment's current signing key. Without a public key, Knock generates the
  // key pair and returns the private key.
  async createSigningKey(
    { flags }: Props,
    publicKey?: string,
  ): Promise<AxiosResponse<SigningKey.CreatedSigningKeyData>> {
    const params = prune({ environment: flags.environment });
    const data = publicKey === undefined ? {} : { public_key: publicKey };

    return this.post("/signing_keys", data, { params });
  }

  // By resources: Domains

  // Domains belong to the account, so these take no environment or branch.
  async listDomains({ flags }: Props): Promise<AxiosResponse<ListDomainResp>> {
    const params = prune({ type: flags.type, ...toPageParams(flags) });

    return this.get("/domains", { params });
  }

  async getDomain(
    { args }: Props,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse<Domain.DomainData>> {
    return this.get(
      `/domains/${encodeURIComponent(String(args.hostname))}`,
      config,
    );
  }

  // Creates the domain or updates the existing one. Fields left out are unchanged.
  async upsertDomain(
    hostname: string,
    domain: Domain.DomainInput,
  ): Promise<AxiosResponse<UpsertDomainResp>> {
    return this.put(`/domains/${encodeURIComponent(hostname)}`, { domain });
  }

  // Starts checking the domain's DNS records. Returns it as pending, or unchanged if it's already
  // pending or verified.
  async verifyDomain(
    hostname: string,
  ): Promise<AxiosResponse<UpsertDomainResp>> {
    return this.put(`/domains/${encodeURIComponent(hostname)}/verify`);
  }

  async deleteDomain(hostname: string): Promise<AxiosResponse<void>> {
    return this.delete(`/domains/${encodeURIComponent(hostname)}`);
  }

  async validateGuide(
    { flags }: Props,
    guide: Guide.GuideInput,
  ): Promise<AxiosResponse<ValidateGuideResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = { guide };

    return this.put(`/guides/${guide.key}/validate`, data, {
      params,
    });
  }

  async upsertGuide<A extends MaybeWithAnnotation>(
    { flags }: Props,
    guide: Guide.GuideInput,
  ): Promise<AxiosResponse<UpsertGuideResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      commit: flags.commit,
      commit_message: flags["commit-message"],
      allow_empty: flags["allow-empty"],
      force: flags.force,
    });
    const data = { guide };

    return this.put(`/guides/${guide.key}`, data, { params });
  }

  async activateGuide({
    args,
    flags,
  }: Props): Promise<AxiosResponse<ActivateGuideResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      status: flags.status,
      from: flags.from,
      until: flags.until,
    });

    return this.put(`/guides/${args.guideKey}/activate`, {}, { params });
  }

  async archiveGuide({
    args,
    flags,
  }: Props): Promise<AxiosResponse<ArchiveGuideResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.delete(`/guides/${encodeURIComponent(String(args.guideKey))}`, {
      params,
    });
  }

  async unarchiveGuide({
    args,
    flags,
  }: Props): Promise<AxiosResponse<UnarchiveGuideResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.put(
      `/guides/${encodeURIComponent(String(args.guideKey))}/unarchive`,
      {},
      { params },
    );
  }

  async discardGuide({
    args,
    flags,
  }: Props): Promise<AxiosResponse<DiscardGuideResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.put(
      `/guides/${encodeURIComponent(String(args.guideKey))}/discard`,
      {},
      { params },
    );
  }

  // By resources: Schemas

  async listSchemas(
    { flags }: Props,
    filters: { itemType?: Schema.SchemaItemType; after?: string } = {},
  ): Promise<AxiosResponse<ListSchemaResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      item_type: filters.itemType,
      after: filters.after,
    });

    return this.get("/schemas", { params });
  }

  async getSchema(
    { flags }: Props,
    itemType: Schema.SchemaItemType,
    collection?: string,
  ): Promise<AxiosResponse<GetSchemaResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      collection,
    });

    return this.get(`/schemas/${itemType}`, { params });
  }

  async upsertSchema(
    { flags }: Props,
    itemType: Schema.SchemaItemType,
    schema: Schema.SchemaData,
    collection?: string,
  ): Promise<AxiosResponse<UpsertSchemaResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      collection,
    });
    const data = { schema };

    return this.put(`/schemas/${itemType}`, data, { params });
  }

  async validateSchema(
    { flags }: Props,
    itemType: Schema.SchemaItemType,
    schema: Schema.SchemaData,
    collection?: string,
  ): Promise<AxiosResponse<ValidateSchemaResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      collection,
    });
    const data = { schema };

    return this.put(`/schemas/${itemType}/validate`, data, { params });
  }

  async listAllChannels(): Promise<Channel[]> {
    const channels: Channel[] = [];
    for await (const channel of this.mgmtClient.channels.list()) {
      channels.push(channel);
    }

    return channels;
  }

  async listAllEnvironments(): Promise<Environment[]> {
    const environments: Environment[] = [];
    for await (const environment of this.mgmtClient.environments.list()) {
      environments.push(environment);
    }

    return environments;
  }

  async getDefaultEnvironmentSlug(): Promise<string> {
    const [defaultEnvironment] = await this.listAllEnvironments();

    if (!defaultEnvironment) {
      throw new Error("No environments are available for this account.");
    }

    return defaultEnvironment.slug;
  }

  // By resources: Headless accounts

  // Creating a headless account takes no authentication, so don't send the
  // credentials of whichever session the command happens to be running in.
  async createHeadlessAccount(
    proofOfWork?: ProofOfWorkSolution,
  ): Promise<AxiosResponse<CreateHeadlessAccountResp>> {
    const data = proofOfWork ? { proof_of_work: proofOfWork } : undefined;

    return this.post("/headless_accounts", data, {
      headers: { Authorization: null, "x-knock-client-id": null },
    });
  }

  // Signing up passes the new token, since this client was built from the
  // session the command started with. Otherwise, uses that session.
  async getHeadlessAccountStatus(
    token?: string,
  ): Promise<AxiosResponse<GetHeadlessAccountStatusResp>> {
    const config = token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
            "x-knock-client-id": null,
          },
        }
      : undefined;

    return this.get("/headless_accounts/status", config);
  }

  async claimHeadlessAccount(
    email: string,
  ): Promise<AxiosResponse<ClaimHeadlessAccountResp>> {
    return this.post("/headless_accounts/claim", { email });
  }

  // By resources: Warehouses and warehouse syncs

  async listWarehouses({
    flags,
  }: Props): Promise<AxiosResponse<ListWarehouseResp>> {
    const params = prune({
      environment: flags.environment,
      ...toPageParams(flags),
    });

    return this.get("/warehouses", { params });
  }

  async getWarehouse({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetWarehouseResp>> {
    const params = prune({ environment: flags.environment });

    return this.get(`/warehouses/${args.warehouseKey}`, { params });
  }

  async listWarehouseSyncs({
    flags,
  }: Props): Promise<AxiosResponse<ListWarehouseSyncResp>> {
    const params = prune({
      environment: flags.environment,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      ...toPageParams(flags),
    });

    return this.get("/warehouse_syncs", { params });
  }

  async getWarehouseSync({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetWarehouseSyncResp>> {
    const params = prune({
      environment: flags.environment,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
    });

    return this.get(`/warehouse_syncs/${args.warehouseSyncKey}`, { params });
  }

  async listWarehouseSyncRuns({
    args,
    flags,
  }: Props): Promise<AxiosResponse<ListWarehouseSyncRunResp>> {
    const params = prune({ environment: flags.environment });

    return this.get(`/warehouse_syncs/${args.warehouseSyncKey}/runs`, {
      params,
    });
  }

  async upsertWarehouseSync(
    { flags }: Props,
    warehouseSync: WarehouseSync.WarehouseSyncInput,
  ): Promise<AxiosResponse<UpsertWarehouseSyncResp>> {
    const params = prune({
      environment: flags.environment,
      commit: flags.commit,
      commit_message: flags["commit-message"],
    });
    const data = { warehouse_sync: warehouseSync };

    return this.put(`/warehouse_syncs/${warehouseSync.key}`, data, { params });
  }

  async validateWarehouseSync(
    { flags }: Props,
    warehouseSync: WarehouseSync.WarehouseSyncInput,
  ): Promise<AxiosResponse<ValidateWarehouseSyncResp>> {
    const params = prune({ environment: flags.environment });
    const data = { warehouse_sync: warehouseSync };

    return this.put(`/warehouse_syncs/${warehouseSync.key}/validate`, data, {
      params,
    });
  }

  async runWarehouseSync({
    args,
    flags,
  }: Props): Promise<AxiosResponse<RunWarehouseSyncResp>> {
    const params = prune({ environment: flags.environment });

    return this.put(
      `/warehouse_syncs/${args.warehouseSyncKey}/run`,
      {},
      {
        params,
      },
    );
  }

  // By resources: Branches

  async rebaseBranch(
    branchSlug: string,
    environment?: string,
  ): Promise<AxiosResponse<Branch>> {
    const params = prune({ environment });

    return this.put(`/branches/${branchSlug}/rebase`, {}, { params });
  }

  // By resources: Reusable requests

  async listReusableRequests<A extends MaybeWithAnnotation>({
    flags,
  }: Props): Promise<AxiosResponse<ListReusableRequestResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
      ...toPageParams(flags),
    });

    return this.get("/reusable_requests", { params });
  }

  async getReusableRequest<A extends MaybeWithAnnotation>({
    args,
    flags,
  }: Props): Promise<AxiosResponse<GetReusableRequestResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      hide_uncommitted_changes: flags["hide-uncommitted-changes"],
    });

    return this.get(`/reusable_requests/${args.reusableRequestKey}`, {
      params,
    });
  }

  async archiveReusableRequest({
    args,
    flags,
  }: Props): Promise<AxiosResponse<ArchiveReusableRequestResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.delete(`/reusable_requests/${args.reusableRequestKey}`, {
      params,
    });
  }

  async upsertReusableRequest<A extends MaybeWithAnnotation>(
    { flags }: Props,
    reusableRequest: AnyObj & { key: string },
  ): Promise<AxiosResponse<UpsertReusableRequestResp<A>>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
      annotate: flags.annotate,
      commit: flags.commit,
      commit_message: flags["commit-message"],
      allow_empty: flags["allow-empty"],
      force: flags.force,
    });
    const data = {
      reusable_request: ReusableRequest.toReusableRequestInput(reusableRequest),
    };

    return this.put(`/reusable_requests/${reusableRequest.key}`, data, {
      params,
    });
  }

  async validateReusableRequest(
    { flags }: Props,
    reusableRequest: AnyObj & { key: string },
  ): Promise<AxiosResponse<ValidateReusableRequestResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });
    const data = {
      reusable_request: ReusableRequest.toReusableRequestInput(reusableRequest),
    };

    return this.put(
      `/reusable_requests/${reusableRequest.key}/validate`,
      data,
      { params },
    );
  }

  async unarchiveReusableRequest({
    args,
    flags,
  }: Props): Promise<AxiosResponse<UnarchiveReusableRequestResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.put(
      `/reusable_requests/${encodeURIComponent(
        String(args.reusableRequestKey),
      )}/unarchive`,
      {},
      { params },
    );
  }

  async discardReusableRequest({
    args,
    flags,
  }: Props): Promise<AxiosResponse<DiscardReusableRequestResp>> {
    const params = prune({
      environment: flags.environment,
      branch: flags.branch,
    });

    return this.put(
      `/reusable_requests/${encodeURIComponent(
        String(args.reusableRequestKey),
      )}/discard`,
      {},
      { params },
    );
  }

  // By resources: Audiences

  async discardAudience({
    args,
    flags,
  }: Props): Promise<AxiosResponse<DiscardAudienceResp>> {
    const params = prune({
      environment: flags.environment,
    });

    return this.put(
      `/audiences/${encodeURIComponent(String(args.audienceKey))}/discard`,
      {},
      { params },
    );
  }

  // Feedback is account-wide. This call does not send environment or branch.

  async createFeedback(
    body: CreateFeedbackBody,
  ): Promise<AxiosResponse<CreateFeedbackResp>> {
    return this.post("/feedback", body);
  }

  // Assets are account-wide. These calls do not send environment or branch.

  async requestAssetUpload(input: {
    mime_type: AssetMimeType | string;
    content_length: number;
    filename?: string;
  }): Promise<AxiosResponse<AssetUpload>> {
    return this.post(
      "/assets/uploads",
      prune({
        mime_type: input.mime_type,
        content_length: input.content_length,
        filename: input.filename,
      }),
    );
  }

  async createAsset(input: {
    key: string;
    filename: string;
  }): Promise<AxiosResponse<Asset>> {
    return this.post("/assets", {
      key: input.key,
      filename: input.filename,
    });
  }

  async archiveAsset(
    assetId: string,
  ): Promise<AxiosResponse<ArchiveAssetResp>> {
    return this.delete(`/assets/${assetId}`);
  }

  async copyAsset(input: {
    bytes: Buffer;
    filename: string;
    mimeType: AssetMimeType;
  }): Promise<Asset> {
    const uploadResp = await this.requestAssetUpload({
      content_length: input.bytes.length,
      filename: input.filename,
      mime_type: input.mimeType,
    });

    if (!isSuccessResp(uploadResp)) {
      throw new Error(formatErrorRespMessage(uploadResp));
    }

    const upload = uploadResp.data;
    if (upload.content_length !== input.bytes.length) {
      throw new Error(
        `The upload URL was signed for ${upload.content_length} bytes, but the file is ${input.bytes.length} bytes. The asset was not created.`,
      );
    }

    const putResp = await putAssetBytes(upload, input.bytes);
    if (!isSuccessResp(putResp)) {
      throw new Error(
        `Upload failed (${putResp.status}). The asset was not created.`,
      );
    }

    const created = await this.createAsset({
      filename: input.filename,
      key: upload.key,
    });

    if (!isSuccessResp(created)) {
      throw new Error(formatErrorRespMessage(created));
    }

    return created.data;
  }

  // By resources: Agent sessions
  //
  // The agent API isn't part of the versioned public API, so these call the
  // client directly instead of going through the `/v1` helpers below.

  async createAgentSession(
    body: CreateAgentSessionBody,
  ): Promise<AxiosResponse<CreateAgentSessionResp>> {
    // Ask for a 202 instead of a held-open response, so the run doesn't depend
    // on this connection staying up. Events are read from the session journal.
    return this.client.post("/agent/sessions", body, {
      headers: { Prefer: "respond-async" },
      timeout: AGENT_START_TIMEOUT_MS,
    });
  }

  // Runs a follow-up prompt in an existing session, which keeps its history.
  async createAgentRun(
    body: CreateAgentSessionBody,
  ): Promise<AxiosResponse<CreateAgentSessionResp>> {
    return this.client.post(`/agent/sessions/${body.id}/runs`, body, {
      headers: { Prefer: "respond-async" },
      timeout: AGENT_START_TIMEOUT_MS,
    });
  }

  async getAgentSessionEvents(
    sessionId: string,
    { offset, signal }: AgentSessionEventsOpts,
  ): Promise<AxiosResponse<AgentEvent[]>> {
    return this.client.get(`/agent/sessions/${sessionId}/events`, {
      params: { offset },
      signal,
      timeout: AGENT_READ_TIMEOUT_MS,
    });
  }

  async streamAgentSessionEvents(
    sessionId: string,
    { offset, signal }: AgentSessionEventsOpts,
  ): Promise<AxiosResponse<Readable>> {
    return this.client.get(`/agent/sessions/${sessionId}/events`, {
      params: { offset, live: "sse" },
      responseType: "stream",
      signal,
      timeout: AGENT_READ_TIMEOUT_MS,
    });
  }

  async stopAgentSession(sessionId: string): Promise<AxiosResponse> {
    return this.client.post(`/agent/session/${sessionId}/stop`, undefined, {
      timeout: AGENT_STOP_TIMEOUT_MS,
    });
  }

  // By resources: Any management API endpoint (`knock mapi`)

  /*
   * Sends a request to any /v1 path. The caller must validate the path first
   * (see resolveMapiPath). Non-2xx responses resolve, they don't throw.
   */
  async mapiRequest(opts: MapiRequestOpts): Promise<AxiosResponse> {
    return this.client.request({
      method: opts.method,
      url: `/${API_VERSION}` + opts.subpath,
      params: opts.params,
      // Keep keys as given (`tags[]`, `a[b]`), rather than axios's own
      // bracket encoding of arrays and objects.
      paramsSerializer: {
        serialize: (params) => buildQueryString(params).slice(1),
      },
      data: opts.data,
      headers: opts.headers,
    });
  }

  /*
   * Fetches the management API's OpenAPI spec. Control serves it without
   * auth, so no token is sent. Throws unless it gets an OpenAPI document.
   */
  async getOpenApiSpec(
    timeoutMs: number = OPENAPI_SPEC_TIMEOUT_MS,
  ): Promise<AnyObj> {
    const resp = await axios.get(mapiBaseUrl(this.apiOrigin) + "/openapi", {
      timeout: timeoutMs,
      headers: { "User-Agent": this.userAgent },
      validateStatus: null,
    });

    if (resp.status !== 200 || typeof resp.data !== "object" || !resp.data) {
      throw new Error(`GET /v1/openapi returned ${resp.status}`);
    }

    if (typeof resp.data.paths !== "object" || resp.data.paths === null) {
      throw new Error("GET /v1/openapi didn't return an OpenAPI document");
    }

    return resp.data as AnyObj;
  }

  // By methods:

  async get(
    subpath: string,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse> {
    return this.client.get(`/${API_VERSION}` + subpath, config);
  }

  async put(
    subpath: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse> {
    return this.client.put(`/${API_VERSION}` + subpath, data, config);
  }

  async post(
    subpath: string,
    data?: unknown,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse> {
    return this.client.post(`/${API_VERSION}` + subpath, data, config);
  }

  async delete(
    subpath: string,
    config?: AxiosRequestConfig,
  ): Promise<AxiosResponse> {
    return this.client.delete(`/${API_VERSION}` + subpath, config);
  }
}

export type T = ApiV1;

export type MapiRequestOpts = {
  method: HttpMethod;
  // A path under /v1 that resolveMapiPath has already validated.
  subpath: string;
  params?: QueryParams;
  data?: unknown;
  headers?: Record<string, string>;
};

/*
 * Agent API types:
 */
export type CreateAgentSessionBody = {
  id: string;
  run_id: string;
  prompt: string;
  source: "api";
  context: { type: string; value: unknown }[];
};

export type CreateAgentSessionResp = {
  session_id: string;
  run_id: string;
  status: "accepted";
};

type AgentSessionEventsOpts = {
  offset: string;
  signal?: AbortSignal;
};

/*
 * API v1 response types:
 */
export type AccountFeatures = {
  translations_allowed?: boolean;
  // Add other features as needed in the future
  [key: string]: boolean | undefined;
};

export type WhoamiResp = {
  account_name: string;
  account_slug: string;
  service_token_name: string | null;
  user_id: string | null;
  user_name?: string | null;
  user_email?: string | null;
  account_features?: AccountFeatures;
};

export type CreateFeedbackBody = {
  message: string;
  context?: Record<string, string>;
};

export type Feedback = {
  id: string;
  created_at: string;
};

export type CreateFeedbackResp = {
  feedback: Feedback;
};

export type ListWorkflowResp<A extends MaybeWithAnnotation = unknown> =
  PaginatedResp<Workflow.WorkflowData<A>>;

export type GetWorkflowResp<A extends MaybeWithAnnotation = unknown> =
  Workflow.WorkflowData<A>;

export type UpsertWorkflowResp<A extends MaybeWithAnnotation = unknown> = {
  workflow?: Workflow.WorkflowData<A>;
  errors?: InputError[];
};

export type ValidateWorkflowResp = {
  workflow?: Workflow.WorkflowData;
  errors?: InputError[];
};

export type ActivateWorkflowResp = {
  workflow?: Workflow.WorkflowData;
  errors?: InputError[];
};

export type ArchiveWorkflowResp = {
  result?: string;
  errors?: InputError[];
};

export type UnarchiveWorkflowResp = {
  workflow?: Workflow.WorkflowData;
  errors?: InputError[];
};

export type DiscardWorkflowResp = {
  workflow?: Workflow.WorkflowData;
  errors?: InputError[];
};

export type RehearseWorkflowResp = {
  workflow_run_id?: string;
  errors?: InputError[];
};

export type ListTranslationResp = PaginatedResp<Translation.TranslationData>;

export type GetTranslationResp = Translation.TranslationData;

export type UpsertTranslationResp = {
  translation?: Translation.TranslationData;
  errors?: InputError[];
};

export type ValidateTranslationResp = {
  translation?: Translation.TranslationData;
  errors?: InputError[];
};

export type ListEmailLayoutResp<A extends MaybeWithAnnotation = unknown> =
  PaginatedResp<EmailLayout.EmailLayoutData<A>>;

export type GetEmailLayoutResp<A extends MaybeWithAnnotation = unknown> =
  EmailLayout.EmailLayoutData<A>;

export type UpsertEmailLayoutResp<A extends MaybeWithAnnotation = unknown> = {
  email_layout?: EmailLayout.EmailLayoutData<A>;
  errors?: InputError[];
};

export type ValidateEmailLayoutResp = {
  email_layout?: EmailLayout.EmailLayoutData;
  errors?: InputError[];
};

export type ListCommitResp = PaginatedResp<Commit>;

export type CommitAllChangesResp = {
  result?: "success";
  errors?: InputError[];
};

export type PromoteAllChangesResp = {
  result?: "success";
  // Null when there were no changes to promote.
  promote_group?: PromoteGroup | null;
  errors?: InputError[];
};

export type PromoteOneChangeResp = {
  commit?: Commit;
  promote_group?: PromoteGroup;
  errors?: InputError[];
};

export type RevertCommitResp = {
  commit?: Commit;
  errors?: InputError[];
};

export type ListPartialResp<A extends MaybeWithAnnotation = unknown> =
  PaginatedResp<Partial.PartialData<A>>;

export type GetPartialResp<A extends MaybeWithAnnotation = unknown> =
  Partial.PartialData<A>;

export type UpsertPartialResp<A extends MaybeWithAnnotation = unknown> = {
  partial?: Partial.PartialData<A>;
  errors?: InputError[];
};

export type ValidatePartialResp = {
  partial?: Partial.PartialData;
  errors?: InputError[];
};

export type ArchivePartialResp = {
  result?: string;
  errors?: InputError[];
};

export type UnarchivePartialResp = {
  partial?: Partial.PartialData;
  errors?: InputError[];
};

export type DiscardPartialResp = {
  partial?: Partial.PartialData;
  errors?: InputError[];
};

export type ListMessageTypeResp<A extends MaybeWithAnnotation = unknown> =
  PaginatedResp<MessageType.MessageTypeData<A>>;

export type GetMessageTypeResp<A extends MaybeWithAnnotation = unknown> =
  MessageType.MessageTypeData<A>;

export type UpsertMessageTypeResp<A extends MaybeWithAnnotation = unknown> = {
  message_type?: MessageType.MessageTypeData<A>;
  errors?: InputError[];
};

export type ValidateMessageTypeResp = {
  message_type?: MessageType.MessageTypeData;
  errors?: InputError[];
};

export type ListGuideResp<A extends MaybeWithAnnotation = unknown> =
  PaginatedResp<Guide.GuideData<A>>;

export type GetGuideResp<A extends MaybeWithAnnotation = unknown> =
  Guide.GuideData<A>;

export type ListGuideGroupResp = PaginatedResp<GuideGroup.GuideGroupData>;

export type GetGuideGroupResp = GuideGroup.GuideGroupData;

export type UpdateGuideGroupResp = {
  guide_group: GuideGroup.GuideGroupData;
};

export type ValidateGuideResp = {
  guide?: Guide.GuideData;
  errors?: InputError[];
};

export type UpsertGuideResp<A extends MaybeWithAnnotation = unknown> = {
  guide?: Guide.GuideData<A>;
  errors?: InputError[];
};

export type ActivateGuideResp = {
  guide?: Guide.GuideData;
  errors?: InputError[];
};

export type ArchiveGuideResp = {
  result?: string;
  errors?: InputError[];
};

export type UnarchiveGuideResp = {
  guide?: Guide.GuideData;
  errors?: InputError[];
};

export type DiscardGuideResp = {
  guide?: Guide.GuideData;
  errors?: InputError[];
};

export type ListSourceResp<A extends MaybeWithAnnotation = unknown> =
  PaginatedResp<Source.SourceData<A>>;

export type ListVariablesParams = {
  environment?: string;
  type?: string;
  after?: string;
  before?: string;
  limit?: number;
};

export type ListApiKeyResp = PaginatedResp<ApiKey.ApiKeyData>;

export type ListSigningKeyResp = PaginatedResp<SigningKey.SigningKeyData>;

export type ListDomainResp = PaginatedResp<Domain.DomainData>;

export type UpsertDomainResp = { domain: Domain.DomainData };

export type ListVariableResp = PaginatedResp<Variable.Variable>;

export type GetSourceResp<A extends MaybeWithAnnotation = unknown> =
  Source.SourceData<A>;

export type ListSchemaResp = PaginatedResp<Schema.SchemaData>;

export type GetSchemaResp = {
  schema?: Schema.SchemaData;
  errors?: InputError[];
};

export type ValidateSchemaResp = {
  valid?: boolean;
  required_permissions?: string[];
  errors?: InputError[];
};

export type UpsertSchemaResp = {
  schema?: Schema.SchemaData;
  errors?: InputError[];
};

export type ListBroadcastResp<A extends MaybeWithAnnotation = unknown> =
  PaginatedResp<Broadcast.BroadcastData<A>>;

export type GetBroadcastResp<A extends MaybeWithAnnotation = unknown> =
  Broadcast.BroadcastData<A>;

export type UpsertBroadcastResp<A extends MaybeWithAnnotation = unknown> = {
  broadcast?: Broadcast.BroadcastData<A>;
  errors?: InputError[];
};

export type ValidateBroadcastResp = {
  broadcast?: Broadcast.BroadcastData;
  errors?: InputError[];
};

export type CancelBroadcastResp = {
  broadcast?: Broadcast.BroadcastData;
  errors?: InputError[];
};

export type ArchiveBroadcastResp = {
  result?: string;
  errors?: InputError[];
};

export type UnarchiveBroadcastResp = {
  broadcast?: Broadcast.BroadcastData;
  errors?: InputError[];
};

export type SendBroadcastResp = {
  broadcast?: Broadcast.BroadcastData;
  errors?: InputError[];
};

export type RunBroadcastResp = {
  broadcast_run_id?: string;
  request_id?: string;
  errors?: InputError[];
};

export type ListBranchResp = PaginatedResp<Branch>;

export type HeadlessAccountStatus =
  | "provisioning"
  | "unclaimed"
  | "claimed"
  | "expired";

export type CreateHeadlessAccountResp = {
  token: string;
  status: "provisioning";
  expires_at: string;
};

export type GetHeadlessAccountStatusResp = {
  status: HeadlessAccountStatus;
  expires_at: string | null;
};

export type ClaimHeadlessAccountResp = {
  claim_url: string;
  user_code: string;
  expires_at: string;
};

export type ListWarehouseResp = PaginatedResp<WarehouseSync.WarehouseData>;

export type GetWarehouseResp = WarehouseSync.WarehouseData;

export type ListWarehouseSyncResp =
  PaginatedResp<WarehouseSync.WarehouseSyncData>;

export type GetWarehouseSyncResp = WarehouseSync.WarehouseSyncData;

export type ListWarehouseSyncRunResp =
  PaginatedResp<WarehouseSync.WarehouseSyncRun>;

export type UpsertWarehouseSyncResp = {
  warehouse_sync: WarehouseSync.WarehouseSyncData;
};

export type ValidateWarehouseSyncResp = {
  warehouse_sync: AnyObj;
};

export type RunWarehouseSyncResp = {
  warehouse_sync: WarehouseSync.WarehouseSyncData;
};

export type ListReusableRequestResp<A extends MaybeWithAnnotation = unknown> =
  PaginatedResp<ReusableRequest.ReusableRequestData<A>>;

export type GetReusableRequestResp<A extends MaybeWithAnnotation = unknown> =
  ReusableRequest.ReusableRequestData<A>;

export type ArchiveReusableRequestResp = {
  result?: string;
  errors?: InputError[];
};

export type DiscardAudienceResp = {
  audience?: Audience.AudienceData;
  errors?: InputError[];
};

export type UnarchiveReusableRequestResp = {
  reusable_request?: ReusableRequest.ReusableRequestData;
  errors?: InputError[];
};

export type DiscardReusableRequestResp = {
  reusable_request?: ReusableRequest.ReusableRequestData;
  errors?: InputError[];
};

export type UpsertReusableRequestResp<A extends MaybeWithAnnotation = unknown> =
  {
    reusable_request?: ReusableRequest.ReusableRequestData<A>;
    errors?: InputError[];
  };

export type ValidateReusableRequestResp = {
  reusable_request?: ReusableRequest.ReusableRequestData;
  errors?: InputError[];
};
