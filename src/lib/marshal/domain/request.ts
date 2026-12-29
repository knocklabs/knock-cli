import { ux } from "@oclif/core";
import { AxiosResponse } from "axios";

import { ApiError } from "@/lib/helpers/error";
import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";
import { spinner } from "@/lib/helpers/ux";

// Reading domains needs read access; changing them needs manage.
export type DomainAccess = "read" | "manage";

const forbiddenHint = (access: DomainAccess): string => {
  const scope = access === "read" ? "Read or Manage" : "Manage";

  return `${
    access === "read" ? "Reading" : "Changing"
  } domains needs a service token with the Domains scope set to ${scope}, or \`knock login\` as a member who can manage account governance.`;
};

// The next step to suggest for a failed domains request, if there is one.
const nextStep = (
  resp: AxiosResponse,
  access: DomainAccess,
  hostname?: string,
): string | undefined => {
  if (resp.status === 403) return forbiddenHint(access);

  switch (resp.data?.code) {
    case "domain_not_verified":
      return `Verify the domain first: knock domain verify ${hostname}`;
    case "domain_in_use":
      return `Remove it from its environments first: knock domain update ${hostname} --active-in none. That only covers your current project, so remove it in any other project too.`;
    default:
      return undefined;
  }
};

// Formats a failed domains request, with the next step to take when there is one.
export const formatDomainErrorMessage = (
  resp: AxiosResponse,
  access: DomainAccess,
  hostname?: string,
): string => {
  // A proxy in between can answer with HTML or nothing, which has no message.
  const message =
    formatErrorRespMessage(resp) || `Request failed (HTTP ${resp.status})`;
  const step = isSuccessResp(resp)
    ? undefined
    : nextStep(resp, access, hostname);

  return step ? `${message}\n\n${step}` : message;
};

// Like withSpinner, but a failed request also says what to do next.
export const withDomainSpinner = async <T>(
  requestFn: () => Promise<AxiosResponse>,
  access: DomainAccess,
): Promise<AxiosResponse<T>> => {
  spinner.start("‣ Loading");
  const resp = await requestFn();

  if (!isSuccessResp(resp)) {
    ux.error(new ApiError(formatDomainErrorMessage(resp, access)));
  }

  spinner.stop();
  return resp;
};
