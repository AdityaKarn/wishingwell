import { z } from "zod";
import { sessionClient } from "@/lib/admin";
import { post } from "@/lib/api";

export const POST = post({ schema: z.object({}) }, async () => {
  await (await sessionClient()).auth.signOut();
  return { ok: true };
});
