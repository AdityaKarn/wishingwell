import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { db, must } from "./db";
import { env } from "./env";

// No 0, 1, l or o, so an address can be read aloud. 32^12 is about 10^18.
const SLUG_ALPHABET = "abcdefghijkmnpqrstuvwxyz23456789";
export const SLUG_PATTERN = /^[a-z2-9]{12}$/;
export const OWNER_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export function newSlug(): string {
  return Array.from({ length: 12 }, () => SLUG_ALPHABET[randomInt(SLUG_ALPHABET.length)]).join("");
}

/** 256 random bits. Only its hash is stored, so the database cannot reveal it. */
export function newOwnerToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function sign(value: string): string {
  return createHmac("sha256", env.appSecret).update(value).digest("base64url");
}

const TICKET_MIN_AGE = 1_500;
const TICKET_MAX_AGE = 6 * 60 * 60_000;

/** A signed timestamp handed out when a form opens. Scripts that post blind have none. */
export function newTicket(): string {
  const issued = Date.now().toString(36);
  return `${issued}.${sign(`ticket:${issued}`)}`;
}

export function ticketIsGood(ticket: string): boolean {
  const [issued, mac] = ticket.split(".");
  if (!issued || !mac) return false;
  const expected = Buffer.from(sign(`ticket:${issued}`));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  const age = Date.now() - parseInt(issued, 36);
  return age >= TICKET_MIN_AGE && age <= TICKET_MAX_AGE;
}

function clientAddress(headers: Headers): string {
  // Vercel sets both of these itself and discards whatever the visitor sent.
  return headers.get("x-real-ip") ?? headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}

export type Limit = { name: string; max: number; seconds: number };

/**
 * Addresses are hashed with a secret and the date before they touch the
 * database, and are never stored beside a wish.
 */
export async function withinLimit(headers: Headers, limit: Limit): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const key = `${limit.name}:${sign(`ip:${day}:${clientAddress(headers)}`)}`;
  return must(await db().rpc("take_rate_limit", { p_key: key, p_limit: limit.max, p_window_seconds: limit.seconds })) === true;
}
