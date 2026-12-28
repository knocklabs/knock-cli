import { AxiosResponse } from "axios";

import { formatErrorRespMessage, isSuccessResp } from "@/lib/helpers/request";

// The next step to suggest for an error code the domains API returns.
const nextStep = (code: unknown, hostname: string): string | undefined => {
  switch (code) {
    case "domain_not_verified":
      return `Verify the domain first: knock domain verify ${hostname}`;
    default:
      return undefined;
  }
};

// Formats a failed domains request, with the next step to take when there is one.
export const formatDomainErrorMessage = (
  resp: AxiosResponse,
  hostname: string,
): string => {
  const message = formatErrorRespMessage(resp);
  const step = isSuccessResp(resp)
    ? undefined
    : nextStep(resp.data?.code, hostname);

  return step ? `${message}\n\n${step}` : message;
};
