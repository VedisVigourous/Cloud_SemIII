import { neon } from "@neondatabase/serverless";
import type {
  DeploymentModel,
  EstimateResult,
  SavedScenarioRecord,
  SavedScenarioSummary,
  ServiceModel,
  WorkloadInput,
} from "./types";

export class DatabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "DATABASE_URL is not configured. Add your Neon Postgres connection string to .env.local (local) or Vercel Environment Variables (production)."
    );
    this.name = "DatabaseNotConfiguredError";
  }
}

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && (url.startsWith("postgres://") || url.startsWith("postgresql://")));
}

function getSql() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url || (!url.startsWith("postgres://") && !url.startsWith("postgresql://"))) {
    throw new DatabaseNotConfiguredError();
  }
  return neon(url);
}

let tableEnsured = false;

export async function ensureScenariosTable() {
  if (tableEnsured) return;
  const sql = getSql();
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
  tableEnsured = true;
}

interface ScenarioRow {
  id: string;
  name: string;
  description: string;
  template_key: string | null;
  inputs_json?: WorkloadInput;
  result_json?: EstimateResult;
  recommended_service: ServiceModel;
  recommended_deployment: DeploymentModel;
  monthly_best_cost: string | number;
  peak_rps: string | number;
  sla_breach_hours: number;
  users_count: number;
  created_at: string | Date;
}

function mapSummary(row: ScenarioRow): SavedScenarioSummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    templateKey: row.template_key,
    recommendedService: row.recommended_service,
    recommendedDeployment: row.recommended_deployment,
    monthlyBestCost: Number(row.monthly_best_cost),
    peakRps: Number(row.peak_rps),
    slaBreachHours: Number(row.sla_breach_hours),
    users: Number(row.users_count),
    createdAt:
      row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at),
  };
}

function mapRecord(row: ScenarioRow): SavedScenarioRecord {
  const summary = mapSummary(row);
  return {
    ...summary,
    inputs: row.inputs_json as WorkloadInput,
    result: row.result_json as EstimateResult,
    shareUrl: `/scenario/${row.id}`,
  };
}

export async function listScenarios(): Promise<SavedScenarioSummary[]> {
  await ensureScenariosTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT
      id, name, description, template_key,
      recommended_service, recommended_deployment,
      monthly_best_cost, peak_rps, sla_breach_hours,
      users_count, created_at
    FROM scenarios
    ORDER BY created_at DESC
    LIMIT 100
  `) as ScenarioRow[];
  return rows.map(mapSummary);
}

export async function getScenarioById(id: string): Promise<SavedScenarioRecord | null> {
  await ensureScenariosTable();
  const sql = getSql();
  const rows = (await sql`
    SELECT
      id, name, description, template_key,
      inputs_json, result_json,
      recommended_service, recommended_deployment,
      monthly_best_cost, peak_rps, sla_breach_hours,
      users_count, created_at
    FROM scenarios
    WHERE id = ${id}
    LIMIT 1
  `) as ScenarioRow[];
  if (rows.length === 0) return null;
  return mapRecord(rows[0]);
}

export async function insertScenario(params: {
  id: string;
  name: string;
  description: string;
  templateKey: string | null;
  inputs: WorkloadInput;
  result: EstimateResult;
}): Promise<SavedScenarioRecord> {
  await ensureScenariosTable();
  const sql = getSql();
  const rows = (await sql`
    INSERT INTO scenarios (
      id, name, description, template_key,
      inputs_json, result_json,
      recommended_service, recommended_deployment,
      monthly_best_cost, peak_rps, sla_breach_hours, users_count
    )
    VALUES (
      ${params.id},
      ${params.name},
      ${params.description},
      ${params.templateKey},
      ${JSON.stringify(params.inputs)}::jsonb,
      ${JSON.stringify(params.result)}::jsonb,
      ${params.result.recommendation.serviceModel},
      ${params.result.recommendation.deploymentModel},
      ${params.result.recommendation.monthlyEstimate},
      ${params.result.trafficSummary.peakRps},
      ${params.result.elasticity.slaBreachHours},
      ${params.inputs.users}
    )
    RETURNING
      id, name, description, template_key,
      inputs_json, result_json,
      recommended_service, recommended_deployment,
      monthly_best_cost, peak_rps, sla_breach_hours,
      users_count, created_at
  `) as ScenarioRow[];
  return mapRecord(rows[0]);
}

export async function deleteScenarioById(id: string): Promise<boolean> {
  await ensureScenariosTable();
  const sql = getSql();
  const rows = (await sql`
    DELETE FROM scenarios
    WHERE id = ${id}
    RETURNING id
  `) as Array<{ id: string }>;
  return rows.length > 0;
}
