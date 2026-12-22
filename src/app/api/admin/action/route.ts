import { z } from "zod";
import { getAdmin } from "@/lib/admin";
import { ApiError, post } from "@/lib/api";
import { db, must } from "@/lib/db";

const id = z.uuid();
const status = z.enum(["pending", "approved", "rejected", "removed"]);

const action = z.discriminatedUnion("action", [
  z.object({ action: z.literal("moderate"), target: z.enum(["wish", "response"]), id, status }),
  z.object({ action: z.literal("erase"), target: z.enum(["wish", "response"]), id }),
  z.object({ action: z.literal("feature"), id, featured: z.boolean() }),
  z.object({ action: z.literal("close_report"), id, status: z.enum(["resolved", "dismissed"]), remove: z.boolean() }),
  z.object({
    action: z.literal("settings"),
    wishesOpen: z.boolean(),
    responsesOpen: z.boolean(),
    maxResponses: z.number().int().min(1, "Allow at least one response.").max(20, "Twenty responses is the most a wish can hold."),
  }),
]);
export type AdminAction = z.input<typeof action>;

const REFUSALS: Record<string, string> = {
  not_found: "That item no longer exists. Refresh to see the latest.",
  limit_reached: "This wish already has its full number of approved responses. Remove one first, or raise the limit in Controls.",
  not_approved: "Only approved wishes can be featured.",
  already_closed: "Another moderator has already closed this report.",
};

export const POST = post({ schema: action }, async (data) => {
  const admin = await getAdmin();
  if (!admin) throw new ApiError(401, "signed_out", "You've been signed out. Please sign in again.");
  const by = { p_admin: admin.id };
  const call = () => {
    switch (data.action) {
      case "moderate":
        return db().rpc(data.target === "wish" ? "moderate_wish" : "moderate_response", { ...by, p_id: data.id, p_status: data.status });
      case "erase":
        return db().rpc("erase_content", { ...by, p_type: data.target, p_id: data.id });
      case "feature":
        return db().rpc("feature_wish", { ...by, p_id: data.id, p_featured: data.featured });
      case "close_report":
        return db().rpc("close_report", { ...by, p_id: data.id, p_status: data.status, p_remove: data.remove });
      case "settings":
        return db().rpc("update_settings", { ...by, p_wishes_open: data.wishesOpen, p_responses_open: data.responsesOpen, p_max: data.maxResponses });
    }
  };
  const result: string = must(await call());
  if (result !== "ok") throw new ApiError(409, result, REFUSALS[result] ?? "That didn't work. Please refresh and try again.");
  return { ok: true };
});
