import fs from "node:fs";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { estimateWorkload } from "../src/lib/calculator";
import { WORKLOAD_TEMPLATES } from "../src/lib/templates";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const raw = fs.readFileSync(envPath, "utf8");
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

async function main() {
  loadEnvLocal();
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error("ERROR: DATABASE_URL is not set. Add it to .env.local or pass it in the environment.");
    process.exit(1);
  }

  const sql = neon(url);

  await sql`
    CREATE TABLE IF NOT EXISTS scenarios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      template_key TEXT,
      inputs_json JSONB NOT NULL,
      result_json JSONB NOT NULL,
      recommended_service TEXT NOT NULL,
      recommended_deployment TEXT NOT NULL,
      monthly_best_cost NUMERIC(12, 2) NOT NULL,
      peak_rps NUMERIC(10, 2) NOT NULL,
      sla_breach_hours INTEGER NOT NULL,
      users_count INTEGER NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    CREATE INDEX IF NOT EXISTS idx_scenarios_created_at
      ON scenarios (created_at DESC)
  `;

  const seeds = WORKLOAD_TEMPLATES.slice(0, 4);
  for (const tpl of seeds) {
    const result = estimateWorkload(tpl.input);
    await sql`
      INSERT INTO scenarios (
        id, name, description, template_key,
        inputs_json, result_json,
        recommended_service, recommended_deployment,
        monthly_best_cost, peak_rps, sla_breach_hours, users_count
      )
      VALUES (
        ${tpl.key},
        ${tpl.input.name ?? tpl.label},
        ${tpl.input.description ?? tpl.summary},
        ${tpl.key},
        ${JSON.stringify(tpl.input)}::jsonb,
        ${JSON.stringify(result)}::jsonb,
        ${result.recommendation.serviceModel},
        ${result.recommendation.deploymentModel},
        ${result.recommendation.monthlyEstimate},
        ${result.trafficSummary.peakRps},
        ${result.elasticity.slaBreachHours},
        ${tpl.input.users}
      )
      ON CONFLICT (id) DO NOTHING
    `;
    console.log(`Seeded (if missing): ${tpl.key}`);
  }

  const countRows = (await sql`SELECT COUNT(*)::int AS count FROM scenarios`) as Array<{ count: number }>;
  console.log(`Done. Total scenarios in database: ${countRows[0].count}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
