import type { Metadata } from "next";
import { ControlsForm } from "@/components/admin/ControlsForm";
import { requireAdmin } from "@/lib/admin";
import { getSettings } from "@/lib/wishes";

export const metadata: Metadata = { title: "Controls" };

export default async function ControlsPage() {
  await requireAdmin();
  return <><h1 className="text-[2.2rem]">Controls</h1><ControlsForm settings={await getSettings()} /></>;
}
