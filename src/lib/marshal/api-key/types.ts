export const API_KEY_TYPES = ["secret", "public"] as const;

export type ApiKeyType = (typeof API_KEY_TYPES)[number];

export type ApiKeyData = {
  id: string;
  name: string;
  type: ApiKeyType;
  scope: string;
  obfuscated_key: string;
  created_at: string;
  updated_at: string;
};

// The key itself is only returned when it's created.
export type CreatedApiKeyData = ApiKeyData & {
  key: string;
};
