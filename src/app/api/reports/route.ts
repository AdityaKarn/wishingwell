import { z } from "zod";
import { ApiError, guardFields, post } from "@/lib/api";
import { db } from "@/lib/db";
import { ownerToken, reportDetails, reportReason, slug } from "@/lib/schemas";
import { hashToken } from "@/lib/security";

const common = { reason: reportReason, details: reportDetails, ...guardFields };

/** Anyone can report a wish. Only its owner can see a response, so only they can report one. */
export const POST = post(
  {
    schema: z.discriminatedUnion("type", [
      z.object({ type: z.literal("wish"), slug, ...common }),
      z.object({ type: z.literal("response"), token: ownerToken, responseId: z.uuid(), ...common }),
    ]),
    guarded: true,
    limit: { name: "report", max: 10, seconds: 3600 },
  },
  async (data) => {
    const target =
      data.type === "wish"
        ? await db().from("wishes").select("id").eq("slug", data.slug).eq("status", "approved").maybeSingle()
        : await db()
            .from("responses")
            .select("id, wishes!inner(owner_token_hash)")
            .eq("id", data.responseId)
            .eq("status", "approved")
            .eq("wishes.owner_token_hash", hashToken(data.token))
            .maybeSingle();
    if (target.error) throw new Error(`Database: ${target.error.message}`);
    if (!target.data) throw new ApiError(404, "not_found", "That note is no longer here.");
    const { error } = await db().from("reports").insert({
      [data.type === "wish" ? "wish_id" : "response_id"]: target.data.id,
      reason: data.reason,
      details: data.details || null,
    });
    if (error) throw new Error(`Database: ${error.message}`);
    return { ok: true };
  },
);
