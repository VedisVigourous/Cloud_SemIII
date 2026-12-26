import { NextRequest, NextResponse } from "next/server";
import { DatabaseNotConfiguredError, getScenarioById } from "@/lib/db";

export const dynamic = "force-dynamic";

const ID_PATTERN = /^[a-z0-9-]{2,64}$/;

export async function GET(request: NextRequest) {
  const a = request.nextUrl.searchParams.get("a")?.trim() ?? "";
  const b = request.nextUrl.searchParams.get("b")?.trim() ?? "";

  if (!ID_PATTERN.test(a) || !ID_PATTERN.test(b)) {
    return NextResponse.json(
      { error: "Provide two valid scenario IDs via query params ?a=<id1>&b=<id2>." },
      { status: 400 }
    );
  }

  try {
    const [scenarioA, scenarioB] = await Promise.all([
      getScenarioById(a),
      getScenarioById(b),
    ]);

    if (!scenarioA) {
      return NextResponse.json({ error: `Scenario "${a}" was not found.` }, { status: 404 });
    }
    if (!scenarioB) {
      return NextResponse.json({ error: `Scenario "${b}" was not found.` }, { status: 404 });
    }

    const deltas = {
      recommendedMonthlyDiff:
        scenarioB.result.recommendation.monthlyEstimate -
        scenarioA.result.recommendation.monthlyEstimate,
      peakRpsDiff:
        scenarioB.result.trafficSummary.peakRps -
        scenarioA.result.trafficSummary.peakRps,
      usersDiff: scenarioB.inputs.users - scenarioA.inputs.users,
      wastePctDiff:
        scenarioB.result.elasticity.overProvisioningWastePct -
        scenarioA.result.elasticity.overProvisioningWastePct,
      slaBreachDiff:
        scenarioB.result.elasticity.slaBreachHours -
        scenarioA.result.elasticity.slaBreachHours,
      savingsByScalingDiff:
        scenarioB.result.elasticity.moneySavedByScaling -
        scenarioA.result.elasticity.moneySavedByScaling,
    };

    return NextResponse.json(
      { a: scenarioA, b: scenarioB, deltas },
      { status: 200 }
    );
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      return NextResponse.json({ error: err.message, code: "DB_UNCONFIGURED" }, { status: 503 });
    }
    console.error("GET /api/scenarios/compare failed:", err);
    return NextResponse.json({ error: "Failed to compare scenarios." }, { status: 500 });
  }
}
