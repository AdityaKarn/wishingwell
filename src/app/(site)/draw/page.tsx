import type { Metadata } from "next";
import { DrawWish } from "@/components/wish/DrawWish";

export const metadata: Metadata = { title: "Draw a wish", description: "Lower the bucket and see which stranger's wish comes up." };

export default function DrawPage() {
  return <DrawWish />;
}
