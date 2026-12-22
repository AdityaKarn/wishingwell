import { z } from "zod";
import { ApiError, guardFields, post } from "@/lib/api";
import { db } from "@/lib/db";
import { wishText } from "@/lib/schemas";
import { hashToken, newOwnerToken, newSlug } from "@/lib/security";
import { mayNeedCare } from "@/lib/text";
import { getSettings } from "@/lib/wishes";

export const POST = post(
  { schema: z.object({ body: wishText, ...guardFields }), guarded: true, limit: { name: "wish", max: 5, seconds: 3600 } },
  async ({ body }) => {
    if (!(await getSettings()).wishes_open) {
      throw new ApiError(403, "closed", "The well is resting and isn't taking new wishes just now. Please come back soon.");
    }
    const slug = newSlug();
    const token = newOwnerToken();
    const needsCare = mayNeedCare(body);
    const { error } = await db().from("wishes").insert({ slug, body, owner_token_hash: hashToken(token), needs_care: needsCare });
    if (error) throw new Error(`Database: ${error.message}`);
    // The only time the token is ever sent. The # keeps it out of server logs,
    // referrers and link previews, because browsers never transmit that part.
    return { publicPath: `/wish/${slug}`, privatePath: `/keep#${token}`, needsCare };
  },
);
