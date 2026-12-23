import Link from "next/link";
import { DeskNav } from "@/components/admin/DeskNav";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/db";

async function waiting(table: "wishes" | "responses" | "reports", status: string) {
  const { count, error } = await db().from(table).select("id", { count: "exact", head: true }).eq("status", status);
  if (error) throw new Error(`Database: ${error.message}`);
  return count ?? 0;
}

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [wishes, responses, reports] = await Promise.all([waiting("wishes", "pending"), waiting("responses", "pending"), waiting("reports", "open")]);
  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-x-6 py-4">
        <Link href="/admin" className="quiet font-serif text-[1.5rem]">The moderators&rsquo; desk</Link>
        <Link href="/" className="quiet link text-[.95rem] text-mist">See the site</Link>
      </header>
      <DeskNav email={admin.email} counts={{ wishes, responses, reports }} />
      <main className="pt-8">{children}</main>
    </div>
  );
}
