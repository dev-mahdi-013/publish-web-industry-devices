function required(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name];
  if (!value) {
    throw new Error(`Missing env variable: ${name}. Check your .env.<mode> file.`);
  }
  return value;
}

const accountsApiUrl = required("VITE_ACCOUNTS_API_URL");

/**
 * The town (industry) service sits on the accounts host in development
 * (`…/<tenant>/accounts/v1` → `…/<tenant>/town/v1`), so it needs no extra
 * variable there; `VITE_INDUSTRY_API_URL` overrides it wherever it lives apart.
 */
function resolveIndustryApiUrl() {
  const explicit = import.meta.env.VITE_INDUSTRY_API_URL;
  if (explicit) return explicit;
  return accountsApiUrl.replace(/\/accounts(\/v\d+)?\/?$/, "/town$1");
}

export const env = {
  accountsApiUrl,
  commerceApiUrl: required("VITE_COMMERCE_API_URL"),
  industryApiUrl: resolveIndustryApiUrl(),
  /**
   * Uploaded public files (the town logo, …) are served from their own host, not under the API base:
   * `…/public/{province}/townLogo/{townId}`. Empty when the deployment does not publish one.
   */
  publicFilesUrl: (import.meta.env.VITE_PUBLIC_FILES_URL ?? "").replace(/\/+$/, ""),
  /** Required by OTP send; it is the Android SMS Retriever hash, so the web client has none of its own */
  otpAppHash: import.meta.env.VITE_OTP_APP_HASH ?? "",
} as const;
