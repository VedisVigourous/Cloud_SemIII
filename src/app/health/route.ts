import { NextResponse } from "next/server";
import { PROJECT_META } from "@/config/cloudwise";

export const dynamic = "force-dynamic";

export async function GET() {
  const commit =
    process.env.VERCEL_GIT_COMMIT_SHA?.trim().slice(0, 7) ||
    process.env.NEXT_PUBLIC_COMMIT_SHA?.trim().slice(0, 7) ||
    "local00";

  return NextResponse.json(
    {
      roll_no: PROJECT_META.rollNo,
      problem: PROJECT_META.problemNumber,
      commit,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
