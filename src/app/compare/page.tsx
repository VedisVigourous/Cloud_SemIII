import { CompareClient } from "@/components/CompareClient";
import { DatabaseNotConfiguredError, getScenarioById, listScenarios } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ a?: string; b?: string }>;
}) {
  const { a, b } = await searchParams;
  let summaries: Awaited<ReturnType<typeof listScenarios>> = [];
  let scenarioA = null;
  let scenarioB = null;
  let dbError: string | null = null;

  try {
    summaries = await listScenarios();
    const idA = a || summaries[0]?.id;
    const idB = b || summaries.find((s) => s.id !== idA)?.id || summaries[0]?.id;

    if (idA && idB) {
      [scenarioA, scenarioB] = await Promise.all([
        getScenarioById(idA),
        getScenarioById(idB),
      ]);
    }
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      dbError = err.message;
    } else {
      console.error("Failed loading /compare:", err);
      dbError = "Unable to connect to Neon Postgres. Check DATABASE_URL.";
    }
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <CompareClient
        summaries={summaries}
        scenarioA={scenarioA}
        scenarioB={scenarioB}
        dbError={dbError}
      />
    </div>
  );
}
