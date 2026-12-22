import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ticketIsGood, withinLimit, type Limit } from "./security";

export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string) {
    super(message);
  }
}

const MAX_BODY_BYTES = 16_000;

/** Browsers send Origin on every POST, so a mismatch means another site is asking. */
function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  let originHost: string | null = null;
  try { originHost = origin ? new URL(origin).host : null; } catch {}
  if (!originHost || originHost !== host) {
    throw new ApiError(403, "bad_origin", "That request came from somewhere else.");
  }
}

/** Fields every public form carries: a honeypot and a signed ticket. */
export const guardFields = {
  fax: z.string().max(200).optional(),
  ticket: z.string().max(200),
};

type Options<S extends z.ZodType> = {
  schema: S;
  limit?: Limit;
  /** Check the honeypot and ticket. */
  guarded?: boolean;
};

/** Origin check, size cap, validation, spam guard, rate limit, then the handler. */
export function post<S extends z.ZodType>(
  options: Options<S>,
  handler: (data: z.output<S>, request: Request) => Promise<object>,
) {
  return async (request: Request) => {
    try {
      assertSameOrigin(request);
      const raw = await request.text();
      if (raw.length > MAX_BODY_BYTES) throw new ApiError(413, "too_large", "That note is too long to carry.");
      let json: unknown;
      try { json = JSON.parse(raw); } catch { throw new ApiError(400, "bad_json", "That note arrived crumpled. Please try again."); }
      const parsed = options.schema.safeParse(json);
      if (!parsed.success) {
        throw new ApiError(400, "invalid", parsed.error.issues[0]?.message ?? "Something in that note isn't right.");
      }
      if (options.guarded) {
        const guard = parsed.data as { fax?: string; ticket: string };
        if (guard.fax || !ticketIsGood(guard.ticket)) {
          throw new ApiError(400, "stale_form", "The ink hadn't quite dried. Please send it once more.");
        }
      }
      if (options.limit && !(await withinLimit(request.headers, options.limit))) {
        throw new ApiError(429, "slow_down", "The department needs a moment to catch up. Please come back a little later.");
      }
      return NextResponse.json(await handler(parsed.data, request));
    } catch (error) {
      if (error instanceof ApiError) {
        return NextResponse.json({ error: { code: error.code, message: error.message } }, { status: error.status });
      }
      console.error(error);
      return NextResponse.json(
        { error: { code: "server", message: "Something went quiet at our end. Nothing was sent, so please try again." } },
        { status: 500 },
      );
    }
  };
}
