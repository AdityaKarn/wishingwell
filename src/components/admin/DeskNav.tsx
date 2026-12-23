"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { send } from "@/lib/client";

type Counts = { wishes: number; responses: number; reports: number };
const LINKS: { href: string; label: string; count?: keyof Counts }[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/wishes", label: "Wishes", count: "wishes" },
  { href: "/admin/responses", label: "Responses", count: "responses" },
  { href: "/admin/reports", label: "Reports", count: "reports" },
  { href: "/admin/controls", label: "Controls" },
  { href: "/admin/log", label: "Log" },
];

export function DeskNav({ email, counts }: { email: string; counts: Counts }) {
  const path = usePathname();
  const router = useRouter();
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 border-b border-peri/25">
      <nav aria-label="Desk" className="relative flex w-full min-w-0 overflow-x-auto md:w-auto">
        {LINKS.map(({ href, label, count }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className="flex min-h-12 shrink-0 items-center gap-2 border-b-2 border-transparent px-3 text-mist first:pl-0 hover:text-cream aria-[current=page]:border-marigold aria-[current=page]:text-cream">
            {label}
            {count && counts[count] > 0 && <span className="rounded-full bg-marigold px-2 text-[.82rem] font-semibold leading-6 text-forest">{counts[count]}<span className="sr-only"> waiting</span></span>}
          </Link>
        ))}
      </nav>
      <div className="flex items-center gap-4 text-[.92rem] text-mist">
        <span className="max-w-56 truncate">{email}</span>
        <button type="button" className="quiet link" onClick={async () => { await send("/api/admin/logout", {}).catch(() => {}); router.replace("/admin/login"); router.refresh(); }}>Sign out</button>
      </div>
    </div>
  );
}
