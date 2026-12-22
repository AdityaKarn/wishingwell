import type { Metadata } from "next";

export const metadata: Metadata = { title: { default: "The desk", template: "%s · The desk" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-svh bg-[#16173a]">{children}</div>;
}
