import type { Metadata } from "next";
import { Actions, type ActionButton } from "@/components/admin/Actions";
import { CareFlag, Empty, Item, Pager, pageRange, readPage, Tabs, when, Words } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

export const metadata: Metadata = { title: "Wishes" };

const TABS: [string, string][] = [["pending", "To read"], ["approved", "In the well"], ["featured", "Featured"], ["rejected", "Declined"], ["removed", "Removed"]];
type Wish = { id: string; slug: string; body: string; status: string; is_featured: boolean; needs_care: boolean; draw_count: number; created_at: string; responses: { status: string }[] };

function buttonsFor(wish: Wish): ActionButton[] {
  const set = (label: string, status: "approved" | "rejected" | "removed", tone?: ActionButton["tone"]): ActionButton => ({ label, tone, action: { action: "moderate", target: "wish", id: wish.id, status } });
  const erase: ActionButton = { label: "Erase forever", tone: "danger", confirm: "Erase this wish, its responses and its reports for good? This can't be undone.", action: { action: "erase", target: "wish", id: wish.id } };
  if (wish.status === "pending") return [set("Approve", "approved", "main"), set("Decline", "rejected"), erase];
  if (wish.status === "approved") return [{ label: wish.is_featured ? "Stop featuring" : "Feature on the homepage", action: { action: "feature", id: wish.id, featured: !wish.is_featured } }, set("Remove from the well", "removed"), erase];
  return [set(wish.status === "removed" ? "Put back in the well" : "Approve after all", "approved"), erase];
}

export default async function WishesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const status = TABS.some(([value]) => value === params.status) ? params.status! : "pending";
  const page = readPage(params.page);
  const query = db().from("wishes").select("id, slug, body, status, is_featured, needs_care, draw_count, created_at, responses(status)", { count: "exact" });
  const filtered = status === "featured" ? query.eq("is_featured", true) : query.eq("status", status);
  // The queue runs oldest first, with anything that may need care at the top.
  const ordered = status === "pending" ? filtered.order("needs_care", { ascending: false }).order("created_at", { ascending: true }) : filtered.order("created_at", { ascending: false });
  const { data, count, error } = await ordered.range(...pageRange(page));
  if (error && error.code !== "PGRST103") throw new Error(`Database: ${error.message}`);
  const wishes = (data ?? []) as Wish[];

  return (
    <>
      <h1 className="text-[2.2rem]">Wishes</h1>
      <Tabs base="/admin/wishes" current={status} options={TABS} />
      {wishes.length === 0 && <Empty>{status === "pending" ? "Every wish has been read." : "Nothing here yet."}</Empty>}
      <ul className="mt-3">
        {wishes.map((wish) => {
          const approved = wish.responses.filter((r) => r.status === "approved").length;
          return (
            <Item key={wish.id}>
              <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[.93rem] text-mist">
                {wish.needs_care && <CareFlag />}
                <span>{when(wish.created_at)}</span>
                {wish.status === "approved" && <><span>Drawn {wish.draw_count} {wish.draw_count === 1 ? "time" : "times"}</span><span>{approved} approved {approved === 1 ? "response" : "responses"}</span><a className="link" href={`/wish/${wish.slug}`} target="_blank">Public page</a></>}
              </div>
              <Words>{wish.body}</Words>
              <div className="mt-4"><Actions buttons={buttonsFor(wish)} /></div>
            </Item>
          );
        })}
      </ul>
      <Pager base="/admin/wishes" status={status} page={page} total={count ?? 0} />
    </>
  );
}
