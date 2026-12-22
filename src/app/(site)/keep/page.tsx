import type { Metadata } from "next";
import { Stage } from "@/components/scene/Stage";
import { Keepsake } from "@/components/wish/Keepsake";

export const metadata: Metadata = {
  title: "Your wish",
  description: "A private page.",
  robots: { index: false, follow: false, noarchive: true },
  referrer: "no-referrer",
};

export default function KeepPage() {
  return <><Stage raised={false} /><Keepsake /></>;
}
