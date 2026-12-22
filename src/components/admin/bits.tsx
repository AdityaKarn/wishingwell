import Link from "next/link";

export const PAGE_SIZE = 25;
export const pageRange = (page: number): [number, number] => [(page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1];
export const readPage = (value: unknown) => Math.min(10_000, Math.max(1, Math.trunc(Number(value)) || 1));

export const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";

export function Tabs({ base, current, options }: { base: string; current: string; options: [value: string, label: string][] }) {
  return (
    <nav aria-label="Filter" className="mt-4 flex flex-wrap gap-2">
      {options.map(([value, label]) => (
        <Link key={value} href={`${base}?status=${value}`} aria-current={current === value ? "true" : undefined}
          className="flex min-h-11 items-center rounded-full border border-lavender/35 px-4 text-haze hover:text-cream aria-[current=true]:border-cream aria-[current=true]:bg-cream aria-[current=true]:text-midnight">{label}</Link>
      ))}
    </nav>
  );
}

export function Pager({ base, status, page, total }: { base: string; status?: string; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (pages === 1) return null;
  const href = (p: number) => `${base}?${new URLSearchParams({ ...(status && { status }), page: String(p) })}`;
  return (
    <nav aria-label="Pages" className="mt-8 flex items-center gap-6">
      {page > 1 && <Link className="quiet link" href={href(page - 1)}>Newer page</Link>}
      <span className="text-haze">Page {page} of {pages}</span>
      {page < pages && <Link className="quiet link" href={href(page + 1)}>Next page</Link>}
    </nav>
  );
}

export function Item({ children }: { children: React.ReactNode }) {
  return <li className="border-b border-lavender/20 py-6">{children}</li>;
}

/** Plain type rather than handwriting: moderators need to read quickly. */
export function Words({ children }: { children: string }) {
  return <p className="max-w-[68ch] whitespace-pre-wrap text-[1.08rem] [overflow-wrap:anywhere]">{children}</p>;
}

export function CareFlag() {
  return <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3a9b5] px-2.5 text-[.88rem] font-semibold leading-6 text-midnight"><span aria-hidden="true">!</span>May need care</span>;
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-14 font-serif text-[1.5rem] text-haze">{children}</p>;
}
