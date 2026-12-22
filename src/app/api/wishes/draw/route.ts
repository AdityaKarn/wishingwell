import { z } from "zod";
import { post } from "@/lib/api";
import { db, must } from "@/lib/db";
import { slug } from "@/lib/schemas";
import { getSettings } from "@/lib/wishes";

export const POST = post(
  { schema: z.object({ seen: z.array(slug).max(200).default([]) }), limit: { name: "draw", max: 60, seconds: 60 } },
  async ({ seen }) => {
    const [rows, settings] = await Promise.all([db().rpc("draw_wish", { p_seen: seen }).then(must), getSettings()]);
    const wish = rows[0];
    if (!wish) return { wish: null };
    return {
      wish: { slug: wish.slug, body: wish.body, full: wish.approved_responses >= settings.max_responses_per_wish },
      responsesOpen: settings.responses_open,
    };
  },
);
