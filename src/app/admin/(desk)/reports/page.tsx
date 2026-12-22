import type { Metadata } from "next";
import { Actions } from "@/components/admin/Actions";
import { Empty, Item, Pager, pageRange, readPage, Tabs, when, Words } from "@/components/admin/bits";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";
import { REPORT_REASONS, type ReportReason } from "@/lib/text";

export const metadata: Metadata = { title: "Reports" };

const TABS: [string, string][] = [["open", "Open"], ["resolved", "Resolved"], ["dismissed", "Dismissed"]];
type Content = { body: string; status: string } | null;
type Report = { id: string; reason: ReportReason; details: string | null; created_at: string; wishes: Content; responses: Content };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const params = await searchParams;
  const status = TABS.some(([value]) => value === params.status) ? params.status! : "open";
  const page = readPage(params.page);
  const { data, count, error } = await db().from("reports")
    .select("id, reason, details, created_at, wishes(body, status), responses(body, status)", { count: "exact" })
    .eq("status", status).order("created_at", { ascending: status === "open" }).range(...pageRange(page));
  if (error && error.code !== "PGRST103") throw new Error(`Database: ${error.message}`);
  const reports = (data ?? []) as unknown as Report[];

  return (
    <>
      <h1 className="text-[2.2rem]">Reports</h1>
      <Tabs base="/admin/reports" current={status} options={TABS} />
      {reports.length === 0 && <Empty>{status === "open" ? "No one has reported anything." : "Nothing here yet."}</Empty>}
      <ul className="mt-3">
        {reports.map((report) => {
          const kind = report.wishes ? "wish" : "response";
          const content = report.wishes ?? report.responses;
          return (
            <Item key={report.id}>
              <p className="mb-2 flex flex-wrap gap-x-4 text-[.93rem] text-haze"><span>Reported {kind}</span><span>{when(report.created_at)}</span>{content && content.status !== "approved" && <span>Already {content.status}</span>}</p>
              <p className="font-semibold text-candle">{REPORT_REASONS[report.reason]}</p>
              {report.details && <p className="max-w-[68ch] whitespace-pre-wrap text-haze [overflow-wrap:anywhere]">They added: {report.details}</p>}
              <div className="mt-3 border-l-2 border-lavender/40 pl-4"><Words>{content?.body ?? ""}</Words></div>
              {status === "open" && (
                <div className="mt-4"><Actions buttons={[
                  { label: `Remove the ${kind}`, tone: "main", action: { action: "close_report", id: report.id, status: "resolved", remove: true } },
                  { label: "Keep it, mark as handled", action: { action: "close_report", id: report.id, status: "resolved", remove: false } },
                  { label: "Dismiss", action: { action: "close_report", id: report.id, status: "dismissed", remove: false } },
                ]} /></div>
              )}
            </Item>
          );
        })}
      </ul>
      <Pager base="/admin/reports" status={status} page={page} total={count ?? 0} />
    </>
  );
}
