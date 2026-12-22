import type { Metadata } from "next";
import { Empty, Pager, pageRange, readPage, when } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Log" };

const VERBS: Record<string, string> = {
  "wish.pending": "Returned a wish to the queue", "wish.approved": "Approved a wish", "wish.rejected": "Declined a wish", "wish.removed": "Removed a wish", "wish.featured": "Featured a wish", "wish.unfeatured": "Stopped featuring a wish", "wish.erased": "Erased a wish forever",
  "response.pending": "Returned a response to the queue", "response.approved": "Approved a response", "response.rejected": "Declined a response", "response.removed": "Removed a response", "response.erased": "Erased a response forever",
  "report.resolved": "Resolved a report", "report.dismissed": "Dismissed a report", "settings.updated": "Changed the controls",
};
type Entry = { id: number; admin_email: string; action: string; target_id: string | null; detail: Record<string, unknown>; created_at: string };

function note({ action, detail }: Entry) {
  if (action === "settings.updated") return `Wishes ${detail.wishes_open ? "open" : "closed"}, responses ${detail.responses_open ? "open" : "closed"}, up to ${detail.max_responses_per_wish} per wish`;
  if (action === "report.resolved") return detail.content_removed ? "Content removed" : "Content kept";
  return detail.from && detail.from !== "pending" ? `Was ${detail.from}` : "";
}

export default async function LogPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const page = readPage((await searchParams).page);
  const { data, count, error } = await db().from("audit_log").select("id, admin_email, action, target_id, detail, created_at", { count: "exact" }).order("id", { ascending: false }).range(...pageRange(page));
  if (error && error.code !== "PGRST103") throw new Error(`Database: ${error.message}`);
  const entries = (data ?? []) as Entry[];
  return (
    <>
      <h1 className="text-[2.2rem]">Log</h1>
      <p className="mt-2 text-haze">Every decision made at this desk. It never includes what people wrote.</p>
      {entries.length === 0 && <Empty>No decisions yet.</Empty>}
      <ol className="mt-4">
        {entries.map((entry) => (
          <li key={entry.id} className="grid gap-x-6 border-b border-lavender/20 py-3 sm:grid-cols-[13rem_minmax(0,1fr)_minmax(0,14rem)]">
            <span className="text-haze">{when(entry.created_at)}</span>
            <span><span className="font-semibold">{VERBS[entry.action] ?? entry.action}</span> <span className="text-haze">{note(entry)}</span>{entry.target_id && <span className="ml-2 text-[.88rem] text-lavender" title={entry.target_id}>{entry.target_id.slice(0, 8)}</span>}</span>
            <span className="truncate text-haze">{entry.admin_email}</span>
          </li>
        ))}
      </ol>
      <Pager base="/admin/log" page={page} total={count ?? 0} />
    </>
  );
}
