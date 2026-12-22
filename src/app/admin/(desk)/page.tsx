import Link from "next/link";
import { DailyChart } from "@/components/admin/DailyChart";
import { requireAdmin } from "@/lib/admin";
import { db, must } from "@/lib/db";

type Stats = {
  wishes: Record<"pending" | "approved" | "rejected" | "removed" | "featured" | "draws", number>;
  responses: Record<"pending" | "approved" | "rejected" | "removed", number>;
  open_reports: number;
  answered_wishes: number;
  daily: { day: string; wishes: number; responses: number }[];
};

export default async function Overview() {
  await requireAdmin();
  const stats: Stats = must(await db().rpc("dashboard_stats"));
  const n = (value: number) => value.toLocaleString("en");
  const queue = [
    { href: "/admin/wishes", count: stats.wishes.pending, one: "wish to read", many: "wishes to read" },
    { href: "/admin/responses", count: stats.responses.pending, one: "response to read", many: "responses to read" },
    { href: "/admin/reports", count: stats.open_reports, one: "open report", many: "open reports" },
  ];
  const facts: [string, string][] = [
    ["Wishes in the well", n(stats.wishes.approved)],
    ["Times a wish was drawn", n(stats.wishes.draws)],
    ["Kind words delivered", n(stats.responses.approved)],
    ["Wishes with a reply", stats.wishes.approved ? `${Math.round((stats.answered_wishes / stats.wishes.approved) * 100)}%` : "None yet"],
    ["Wishes declined or removed", n(stats.wishes.rejected + stats.wishes.removed)],
    ["Responses declined or removed", n(stats.responses.rejected + stats.responses.removed)],
  ];
  return (
    <>
      <h1 className="text-[2.2rem]">{queue.some((q) => q.count) ? "Waiting for you" : "All caught up"}</h1>
      <ul className="mt-5 grid gap-3 sm:grid-cols-3">
        {queue.map((q) => (
          <li key={q.href}>
            <Link href={q.href} className={`block rounded-md px-5 py-4 transition hover:brightness-110 ${q.count ? "bg-gold text-midnight" : "bg-dusk text-haze"}`}>
              <span className="block text-[2.4rem] font-semibold leading-tight">{n(q.count)}</span>{q.count === 1 ? q.one : q.many}
            </Link>
          </li>
        ))}
      </ul>
      <section aria-label="Activity" className="mt-12"><DailyChart days={stats.daily} /></section>
      <section aria-label="Totals" className="mt-12">
        <h2 className="text-[1.5rem]">Since opening</h2>
        <dl className="mt-3 grid gap-x-12 sm:grid-cols-2">
          {facts.map(([name, value]) => (
            <div key={name} className="flex items-baseline justify-between gap-4 border-b border-lavender/20 py-3"><dt className="text-haze">{name}</dt><dd className="text-[1.3rem] font-semibold tabular-nums">{value}</dd></div>
          ))}
        </dl>
      </section>
    </>
  );
}
