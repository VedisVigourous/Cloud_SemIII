import { NextRequest, NextResponse } from "next/server";
import {
  DatabaseNotConfiguredError,
  deleteScenarioById,
  getScenarioById,
} from "@/lib/db";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[a-z0-9-]{2,64}$/;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!ID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Invalid scenario ID format." }, { status: 400 });
  }

  try {
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json({ error: `Scenario "${id}" was not found.` }, { status: 404 });
    }
    return NextResponse.json({ scenario }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "DB_UNCONFIGURED" }, { status: 503 });
    }
    console.error(`GET /api/scenarios/${id} failed:`, err);
    return NextResponse.json({ error: "Failed to load scenario." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!ID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Invalid scenario ID format." }, { status: 400 });
  }

  try {
    const deleted = await deleteScenarioById(id);
    if (!deleted) {
      return NextResponse.json({ error: `Scenario "${id}" was not found.` }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id }, { status: 200 });
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "DB_UNCONFIGURED" }, { status: 503 });
    }
    console.error(`DELETE /api/scenarios/${id} failed:`, err);
    return NextResponse.json({ error: "Failed to delete scenario." }, { status: 500 });
  }
}
