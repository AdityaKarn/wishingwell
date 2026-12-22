import { NextResponse } from "next/server";
import { newTicket } from "@/lib/security";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ ticket: newTicket() });
}
