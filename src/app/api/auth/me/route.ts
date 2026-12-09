import { NextResponse } from "next/server";
import { getCurrentOrg } from "@/lib/auth";

export async function GET() {
  const org = await getCurrentOrg();
  if (!org) {
    return NextResponse.json({ organization: null }, { status: 401 });
  }
  return NextResponse.json({ organization: org });
}
