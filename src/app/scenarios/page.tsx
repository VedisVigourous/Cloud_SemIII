import { ScenariosVaultClient } from "@/components/ScenariosVaultClient";
import { DatabaseNotConfiguredError, listScenarios } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ScenariosPage() {
  let scenarios: Awaited<ReturnType<typeof listScenarios>> = [];
  let dbError: string | null = null;

  try {
    scenarios = await listScenarios();
  } catch (err) {
    if (err instanceof DatabaseNotConfiguredError) {
      dbError = err.message;
    } else {
      console.error("Failed loading /scenarios:", err);
      dbError = "Unable to connect to Neon Postgres right now. Check DATABASE_URL.";
    }
  }

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <ScenariosVaultClient initialScenarios={scenarios} dbError={dbError} />
    </div>
  );
}
