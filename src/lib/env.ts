import "server-only";
import { createHmac } from "node:crypto";

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See .env.example.`);
  return value;
}

export const env = {
  get supabaseUrl() { return required("SUPABASE_URL"); },
  get supabasePublishableKey() { return required("SUPABASE_PUBLISHABLE_KEY"); },
  get supabaseSecretKey() { return required("SUPABASE_SECRET_KEY"); },
  /** Signs form tickets and hides addresses. Without one of its own, the site derives it from the Supabase secret key. */
  get appSecret() {
    const own = process.env.APP_SECRET?.trim() ?? "";
    return own.length >= 32 ? own : createHmac("sha256", this.supabaseSecretKey).update(`the-wishing-well:${own}`).digest("base64url");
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
