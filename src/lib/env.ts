import "server-only";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const env = {
  get supabaseUrl() { return required("SUPABASE_URL"); },
  get supabasePublishableKey() { return required("SUPABASE_PUBLISHABLE_KEY"); },
  get supabaseSecretKey() { return required("SUPABASE_SECRET_KEY"); },
  get appSecret() {
    const secret = required("APP_SECRET");
    if (secret.length < 32) throw new Error("APP_SECRET must be at least 32 characters.");
    return secret;
  },
  get siteUrl() {
    if (process.env.SITE_URL) return process.env.SITE_URL;
    const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    return vercel ? `https://${vercel}` : "http://localhost:3000";
  },
  /** Null until configured, or if the value is not a web address. */
  get supportUrl(): string | null {
    const url = process.env.BUY_ME_A_COFFEE_URL;
    return url && /^https:\/\//.test(url) ? url : null;
  },
};
