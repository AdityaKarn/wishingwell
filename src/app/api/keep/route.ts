import { z } from "zod";
import { ApiError, post } from "@/lib/api";
import { db } from "@/lib/db";
import { ownerToken } from "@/lib/schemas";
import { hashToken } from "@/lib/security";

/** The owner's view. The token travels in the body so it never appears in a URL we receive. */
export const POST = post(
  { schema: z.object({ token: ownerToken }), limit: { name: "keep", max: 60, seconds: 600 } },
  async ({ token }) => {
    const { data, error } = await db()
      .from("wishes")
      .select("slug, body, status, created_at, responses(id, body, moderated_at)")
      .eq("owner_token_hash", hashToken(token))
      .eq("responses.status", "approved")
      .order("moderated_at", { referencedTable: "responses", ascending: true })
      .maybeSingle();
    if (error) throw new Error(`Database: ${error.message}`);
    if (!data) throw new ApiError(404, "not_found", "We couldn't find a wish for this link. Check that you copied all of it.");
    return {
      wish: { slug: data.slug, body: data.body, status: data.status, createdAt: data.created_at },
      responses: data.responses.map((r) => ({ id: r.id, body: r.body })),
    };
  },
);
