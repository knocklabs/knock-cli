export const formatCommandScope = (flags: {
  environment?: string;
  branch?: string;
}): string => {
  const { environment, branch } = flags;

  if (branch) return `\`${branch}\` branch`;
  if (environment) return `\`${environment}\` environment`;

  return "account default environment";
};

/*
 * Formats the scope flags of a command run, so a follow-up command printed as
 * a hint targets the same environment and branch.
 */
export const formatScopeFlags = (flags: {
  environment?: string;
  branch?: string;
}): string => {
  const { environment, branch } = flags;

  return [
    environment ? `--environment ${environment}` : undefined,
    branch ? `--branch ${branch}` : undefined,
  ]
    .filter(Boolean)
    .join(" ");
};
