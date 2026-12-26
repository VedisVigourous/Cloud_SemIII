"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { cn, formatInr, formatInrCompact, formatNumber } from "@/lib/format";
import type { SavedScenarioRecord, SavedScenarioSummary } from "@/lib/types";

interface CompareClientProps {
  summaries: SavedScenarioSummary[];
  scenarioA: SavedScenarioRecord | null;
  scenarioB: SavedScenarioRecord | null;
  dbError: string | null;
}

export function CompareClient({
  summaries,
  scenarioA,
  scenarioB,
  dbError,
}: CompareClientProps) {
  const router = useRouter();
  const [selA, setSelA] = useState(scenarioA?.id ?? summaries[0]?.id ?? "");
  const [selB, setSelB] = useState(
    scenarioB?.id ?? summaries[1]?.id ?? summaries[0]?.id ?? ""
  );

  const applySelection = (nextA: string, nextB: string) => {
    setSelA(nextA);
    setSelB(nextB);
    if (nextA && nextB) {
      router.push(`/compare?a=${encodeURIComponent(nextA)}&b=${encodeURIComponent(nextB)}`);
    }
  };

  const costData =
    scenarioA && scenarioB
      ? scenarioA.result.costComparison.map((optA, idx) => {
          const optB = scenarioB.result.costComparison[idx];
          return {
            name: optA.shortLabel,
            A: optA.total,
            B: optB.total,
          };
        })
      : [];

  const trafficData =
    scenarioA && scenarioB
      ? scenarioA.inputs.trafficCurve.map((valA, hour) => ({
          label: `${String(hour).padStart(2, "0")}:00`,
          A: valA,
          B: scenarioB.inputs.trafficCurve[hour],
        }))
      : [];

  return (
    <div className="space-y-6">
      <div className="border-b border-rule pb-5 space-y-1.5">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-pine font-medium">
          Side-by-Side Architecture Comparison
        </div>
        <h1 className="font-serif text-[32px] sm:text-[36px] font-medium tracking-tight text-ink leading-none">
          Compare Any Two Saved Scenarios
        </h1>
        <p className="text-[14px] text-ink-soft">
          Contrast monthly bills, peak-to-average elasticity, and SLA breach exposure directly.
        </p>
      </div>

      {dbError && (
        <div className="bg-vermilion-wash border border-vermilion/30 text-vermilion text-[13px] p-4 rounded-[2px]">
          {dbError}
        </div>
      )}

      {/* Selectors */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-sheet border border-rule p-4 rounded-[2px]">
        <div className="space-y-1.5">
          <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-pine block">
            Scenario A (Deep Pine)
          </label>
          <select
            value={selA}
            onChange={(e) => applySelection(e.target.value, selB)}
            className="w-full bg-paper border border-rule-strong rounded-[2px] px-3 py-2 text-[13px] text-ink focus:outline-none focus:border-pine"
          >
            {summaries.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.recommendedDeployment} {s.recommendedService} · {formatInr(s.monthlyBestCost)}/mo)
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-navy block">
            Scenario B (Slate Navy)
          </label>
          <select
            value={selB}
            onChange={(e) => applySelection(selA, e.target.value)}
            className="w-full bg-paper border border-rule-strong rounded-[2px] px-3 py-2 text-[13px] text-ink focus:outline-none focus:border-navy"
          >
            {summaries.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.recommendedDeployment} {s.recommendedService} · {formatInr(s.monthlyBestCost)}/mo)
              </option>
            ))}
          </select>
        </div>
      </div>

      {scenarioA && scenarioB ? (
        <>
          {/* Headline Comparison Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { tag: "Scenario A", accent: "border-t-pine", data: scenarioA },
              { tag: "Scenario B", accent: "border-t-navy", data: scenarioB },
            ].map(({ tag, accent, data }) => (
              <div
                key={tag}
                className={cn(
                  "bg-sheet border border-rule border-t-[3px] p-5 rounded-[2px] space-y-2",
                  accent
                )}
              >
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  {tag} · {data.id}
                </div>
                <div className="font-serif text-[24px] font-medium text-ink leading-tight">
                  {data.name}
                </div>
                <div className="flex items-baseline justify-between pt-2 border-t border-rule">
                  <span className="font-mono text-[12px] text-ink-soft">
                    {data.result.recommendation.deploymentModel}{" "}
                    <strong>{data.result.recommendation.serviceModel}</strong>
                  </span>
                  <span className="font-serif text-[26px] font-medium tabular-nums text-ink">
                    {formatInr(data.result.recommendation.monthlyEstimate)}
                    <span className="font-mono text-[11px] text-ink-muted">/mo</span>
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <div className="bg-sheet border border-rule p-5 rounded-[2px] space-y-3">
              <h3 className="font-serif text-[19px] font-medium text-ink">
                Monthly Cost Side-by-Side
              </h3>
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={costData} margin={{ top: 8, right: 10, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="2 3" stroke="#E2DDD3" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#4E555D", fontSize: 10, fontFamily: "var(--font-ibm-plex-mono)" }}
                      axisLine={{ stroke: "#C9C2B5" }}
                      tickLine={false}
                    />
                    <YAxis
                      tickFormatter={(v) => formatInrCompact(Number(v))}
                      tick={{ fill: "#767D85", fontSize: 10, fontFamily: "var(--font-ibm-plex-mono)" }}
                      axisLine={false}
                      tickLine={false}
                      width={60}
                    />
                    <Tooltip formatter={(value) => formatInr(Number(value))} />
                    <Legend wrapperStyle={{ fontSize: "11px", fontFamily: "var(--font-ibm-plex-mono)" }} />
                    <Bar dataKey="A" name={scenarioA.name} fill="#0E4D3A" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                    <Bar dataKey="B" name={scenarioB.name} fill="#1E4E79" radius={[2, 2, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-sheet border border-rule p-5 rounded-[2px] space-y-3">
              <h3 className="font-serif text-[19px] font-medium text-ink">
                24-Hour Traffic Curve Overlay
              </h3>
              <div className="h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trafficData} margin={{ top: 8, right: 10, left: 0, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="2 3" stroke="#E2DDD3" vertical={false} />
                    <XAxis
                      dataKey="label"
                      interval={3}
                      tick={{ fill: "#4E555D", fontSize: 10, fontFamily: "var(--font-ibm-plex-mono)" }}
                      axisLine={{ stroke: "#C9C2B5" }}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "#767D85", fontSize: 10, fontFamily: "var(--font-ibm-plex-mono)" }}
                      axisLine={false}
                      tickLine={false}
                      width={40}
                    />
                    <Tooltip />
                    <Legend wrapperStyle={{ fontSize: "11px", fontFamily: "var(--font-ibm-plex-mono)" }} />
                    <Line type="monotone" dataKey="A" name={scenarioA.name} stroke="#0E4D3A" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                    <Line type="monotone" dataKey="B" name={scenarioB.name} stroke="#1E4E79" strokeWidth={2.2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Diff Ledger Table */}
          <div className="bg-sheet border border-rule rounded-[2px] overflow-x-auto">
            <table className="w-full text-[13px] border-collapse">
              <thead>
                <tr className="bg-ledger border-b border-rule-strong font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted text-left">
                  <th className="py-2.5 px-4">Metric</th>
                  <th className="py-2.5 px-4 text-right text-pine">{scenarioA.name}</th>
                  <th className="py-2.5 px-4 text-right text-navy">{scenarioB.name}</th>
                  <th className="py-2.5 px-4 text-right">Delta (B − A)</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[12px] tabular-nums">
                {[
                  {
                    label: "Recommended Monthly Cost",
                    a: formatInr(scenarioA.result.recommendation.monthlyEstimate),
                    b: formatInr(scenarioB.result.recommendation.monthlyEstimate),
                    diff: `${
                      scenarioB.result.recommendation.monthlyEstimate -
                        scenarioA.result.recommendation.monthlyEstimate >=
                      0
                        ? "+"
                        : ""
                    }${formatInr(
                      scenarioB.result.recommendation.monthlyEstimate -
                        scenarioA.result.recommendation.monthlyEstimate
                    )}`,
                  },
                  {
                    label: "Optimal Mixed Plan",
                    a: formatInr(scenarioA.result.mixedPlan.totalMonthly),
                    b: formatInr(scenarioB.result.mixedPlan.totalMonthly),
                    diff: formatInr(
                      scenarioB.result.mixedPlan.totalMonthly -
                        scenarioA.result.mixedPlan.totalMonthly
                    ),
                  },
                  {
                    label: "Users",
                    a: formatNumber(scenarioA.inputs.users),
                    b: formatNumber(scenarioB.inputs.users),
                    diff: `${scenarioB.inputs.users - scenarioA.inputs.users >= 0 ? "+" : ""}${formatNumber(
                      scenarioB.inputs.users - scenarioA.inputs.users
                    )}`,
                  },
                  {
                    label: "Peak Traffic (req/s)",
                    a: formatNumber(scenarioA.result.trafficSummary.peakRps),
                    b: formatNumber(scenarioB.result.trafficSummary.peakRps),
                    diff: `${
                      scenarioB.result.trafficSummary.peakRps -
                        scenarioA.result.trafficSummary.peakRps >=
                      0
                        ? "+"
                        : ""
                    }${formatNumber(
                      scenarioB.result.trafficSummary.peakRps -
                        scenarioA.result.trafficSummary.peakRps
                    )}`,
                  },
                  {
                    label: "Over-Provision Waste (%)",
                    a: `${scenarioA.result.elasticity.overProvisioningWastePct.toFixed(1)}%`,
                    b: `${scenarioB.result.elasticity.overProvisioningWastePct.toFixed(1)}%`,
                    diff: `${(
                      scenarioB.result.elasticity.overProvisioningWastePct -
                      scenarioA.result.elasticity.overProvisioningWastePct
                    ).toFixed(1)}%`,
                  },
                  {
                    label: "SLA Breach Hours / Day",
                    a: `${scenarioA.result.elasticity.slaBreachHours} hr`,
                    b: `${scenarioB.result.elasticity.slaBreachHours} hr`,
                    diff: `${
                      scenarioB.result.elasticity.slaBreachHours -
                      scenarioA.result.elasticity.slaBreachHours
                    } hr`,
                  },
                  {
                    label: "Storage / Egress",
                    a: `${scenarioA.inputs.storageGb} / ${scenarioA.inputs.transferOutGb} GB`,
                    b: `${scenarioB.inputs.storageGb} / ${scenarioB.inputs.transferOutGb} GB`,
                    diff: "—",
                  },
                ].map((row) => (
                  <tr key={row.label} className="border-b border-rule last:border-b-0">
                    <td className="py-2.5 px-4 font-sans font-medium text-ink">{row.label}</td>
                    <td className="py-2.5 px-4 text-right text-ink">{row.a}</td>
                    <td className="py-2.5 px-4 text-right text-ink">{row.b}</td>
                    <td className="py-2.5 px-4 text-right text-ink-soft">{row.diff}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="bg-sheet border border-rule p-10 text-center text-ink-soft text-sm rounded-[2px]">
          Save at least two scenarios in Neon Postgres to run a side-by-side comparison.
        </div>
      )}
    </div>
  );
}
