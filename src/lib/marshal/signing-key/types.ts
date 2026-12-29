export type SigningKeyData = {
  id: string;
  created_at: string;
};

// The private key is only returned when Knock generates it.
export type CreatedSigningKeyData = SigningKeyData & {
  private_key?: string;
};
