import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/calculator";
import {
  DatabaseNotConfiguredError,
  insertScenario,
  listScenarios,
} from "@/lib/db";
import { slugify } from "@/lib/format";
import { formatZodErrors, saveScenarioSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const scenarios = await listScenarios();
    return NextResponse.json({ scenarios }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "DB_UNCONFIGURED" }, { status: 503 });
    }
    console.error("GET /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to load saved scenarios from database." },
      { status: 500 }
    );
  }
}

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

  const parsed = saveScenarioSchema.safeParse(body);
  if (!parsed.success) {
    const details = formatZodErrors(parsed.error);
    return NextResponse.json(
      { error: details.message, fieldErrors: details.fieldErrors },
      { status: 400 }
    );
  }

  const inputs = parsed.data;
  // Recompute authoritatively on the server — never trust client totals.
  const result = estimateWorkload(inputs);
  const shortSuffix = crypto.randomBytes(3).toString("hex");
  const id = `${slugify(inputs.name).slice(0, 20)}-${shortSuffix}`;

  try {
    const saved = await insertScenario({
      id,
      name: inputs.name,
      description: inputs.description ?? "",
      templateKey: inputs.templateKey ?? null,
      inputs,
      result,
    });
    return NextResponse.json(
      {
        id: saved.id,
        shareUrl: saved.shareUrl,
        scenario: saved,
      },
      { status: 201 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "DB_UNCONFIGURED" }, { status: 503 });
    }
    console.error("POST /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to save scenario to database." },
      { status: 500 }
    );
  }
}
