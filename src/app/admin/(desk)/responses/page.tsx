import type { Metadata } from "next";
import { Actions, type ActionButton } from "@/components/admin/Actions";
import { CareFlag, Empty, Item, Pager, pageRange, readPage, Tabs, when, Words } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Responses" };

const TABS: [string, string][] = [["pending", "To read"], ["approved", "Delivered"], ["rejected", "Declined"], ["removed", "Removed"]];
type Response = { id: string; body: string; status: string; needs_care: boolean; created_at: string; wishes: { body: string; status: string } };

function buttonsFor(response: Response): ActionButton[] {
  const set = (label: string, status: "approved" | "rejected" | "removed", tone?: ActionButton["tone"]): ActionButton => ({ label, tone, action: { action: "moderate", target: "response", id: response.id, status } });
  const erase: ActionButton = { label: "Erase forever", tone: "danger", confirm: "Erase this response for good? This can't be undone.", action: { action: "erase", target: "response", id: response.id } };
  if (response.status === "pending") return [set("Approve and deliver", "approved", "main"), set("Decline", "rejected"), erase];
  if (response.status === "approved") return [set("Remove", "removed"), erase];
  return [set("Approve after all", "approved"), erase];
}

export default async function ResponsesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const status = TABS.some(([value]) => value === params.status) ? params.status! : "pending";
  const page = readPage(params.page);
  const query = db().from("responses").select("id, body, status, needs_care, created_at, wishes!inner(body, status)", { count: "exact" }).eq("status", status);
  const ordered = status === "pending" ? query.order("needs_care", { ascending: false }).order("created_at", { ascending: true }) : query.order("created_at", { ascending: false });
  const { data, count, error } = await ordered.range(...pageRange(page));
  if (error && error.code !== "PGRST103") throw new Error(`Database: ${error.message}`);
  const responses = (data ?? []) as unknown as Response[];

  return (
    <>
      <h1 className="text-[2.2rem]">Responses</h1>
      <Tabs base="/admin/responses" current={status} options={TABS} />
      {responses.length === 0 && <Empty>{status === "pending" ? "Every response has been read." : "Nothing here yet."}</Empty>}
      <ul className="mt-3">
        {responses.map((response) => (
          <Item key={response.id}>
            <div className="mb-2 flex flex-wrap items-center gap-4 text-[.93rem] text-mist">{response.needs_care && <CareFlag />}<span>{when(response.created_at)}</span></div>
            <p className="mb-3 max-w-[72ch] whitespace-pre-wrap text-[.98rem] text-mist [overflow-wrap:anywhere]"><span className="font-semibold">In reply to{response.wishes.status !== "approved" ? ` (this wish is ${response.wishes.status})` : ""}:</span> {response.wishes.body}</p>
            <Words>{response.body}</Words>
            <div className="mt-4"><Actions buttons={buttonsFor(response)} /></div>
          </Item>
        ))}
      </ul>
      <Pager base="/admin/responses" status={status} page={page} total={count ?? 0} />
    </>
  );
}
