import { z } from "zod";
import { sessionClient } from "@/lib/admin";
import { ApiError, post } from "@/lib/api";

const REFUSED = "That email and password don't match a moderator.";

export const POST = post(
  { schema: z.object({ email: z.email("Please enter your email."), password: z.string().min(1, "Please enter your password.").max(200) }), limit: { name: "login", max: 8, seconds: 900 } },
  async ({ email, password }) => {
    const supabase = await sessionClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error && (error.status ?? 500) >= 500) throw error;
    if (error || !data.user) throw new ApiError(401, "refused", REFUSED);
    const { data: row } = await supabase.from("admin_users").select("user_id").eq("user_id", data.user.id).maybeSingle();
    if (!row) {
      await supabase.auth.signOut();
      throw new ApiError(401, "refused", REFUSED);
    }
    return { ok: true };
  },
);
