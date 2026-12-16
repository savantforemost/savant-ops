import { NextRequest, NextResponse } from "next/server";
import { clearAuthCookies, parseBffEnv } from "@/lib/bff/server";

export async function POST(req: NextRequest) {
  const env = parseBffEnv(req.headers.get("x-ops-env"));
  const res = NextResponse.json({ success: true });
  clearAuthCookies(res, env);
  return res;
}
