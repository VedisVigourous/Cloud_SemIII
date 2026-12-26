import { NextRequest, NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/calculator";
import { formatZodErrors, workloadInputSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = workloadInputSchema.safeParse(body);
  if (!parsed.success) {
    const details = formatZodErrors(parsed.error);
    return NextResponse.json(
      {
        error: details.message,
        fieldErrors: details.fieldErrors,
      },
      { status: 400 }
    );
  }

  const result = estimateWorkload(parsed.data);
  return NextResponse.json(result, { status: 200 });
}
