import { z } from "zod";
import { ApiError, guardFields, post } from "@/lib/api";
import { db, must } from "@/lib/db";
import { responseText, slug } from "@/lib/schemas";
import { mayNeedCare } from "@/lib/text";

const REFUSALS: Record<string, [number, string]> = {
  closed: [403, "We aren't taking replies just now. Please come back soon."],
  not_found: [404, "This wish is no longer in the well."],
  full: [409, "This wish has already received all the kindness it can hold. Perhaps another one is waiting."],
};

export const POST = post(
  { schema: z.object({ slug, body: responseText, ...guardFields }), guarded: true, limit: { name: "response", max: 10, seconds: 3600 } },
  async (data) => {
    const result: string = must(
      await db().rpc("submit_response", { p_slug: data.slug, p_body: data.body, p_needs_care: mayNeedCare(data.body) }),
    );
    if (result !== "ok") throw new ApiError(...([REFUSALS[result][0], result, REFUSALS[result][1]] as const));
    return { ok: true };
  },
);
