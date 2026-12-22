import { NextResponse } from "next/server";
import { countApprovedWishes } from "@/lib/wishes";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ wishes: await countApprovedWishes() });
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: { code: "server", message: "The counter is resting." } }, { status: 503 });
  }
}
