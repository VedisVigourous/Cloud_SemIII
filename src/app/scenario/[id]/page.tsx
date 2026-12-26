import Link from "next/link";
import { notFound } from "next/navigation";
import { ScenarioSnapshotClient } from "@/components/ScenarioSnapshotClient";
import { DatabaseNotConfiguredError, getScenarioById } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ScenarioDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let scenario = null;
  let dbError: string | null = null;
  try {
    scenario = await getScenarioById(id);
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      dbError = err.message;
    } else {
      console.error(`Error loading scenario ${id}:`, err);
      dbError = "Database lookup failed. Verify DATABASE_URL.";
    }
  }

  if (dbError) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-3">
        <h1 className="font-serif text-2xl text-ink">Database Unavailable</h1>
        <p className="text-sm text-ink-soft">{dbError}</p>
        <Link href="/" className="inline-block font-mono text-xs text-pine underline">
          Return to Workbench
        </Link>
      </div>
    );
  }

  if (!scenario) {
    notFound();
  }

  return <ScenarioSnapshotClient scenario={scenario} />;
}
