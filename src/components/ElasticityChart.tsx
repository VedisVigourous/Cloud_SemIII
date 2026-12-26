"use client";

import { AlertTriangle, CheckCircle2 } from "lucide-react";
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { ElasticitySimulation } from "@/lib/types";
import { formatInr, formatNumber } from "@/lib/format";

interface ElasticityChartProps {
  simulation: ElasticitySimulation;
  scaleUpDelayHours: number;
  targetUtilisation: number;
}

export function ElasticityChart({
  simulation,
  scaleUpDelayHours,
  targetUtilisation,
}: ElasticityChartProps) {
  const chartData = simulation.hourly.map((pt) => ({
    ...pt,
    breachBar: pt.isSlaBreach ? pt.needed : 0,
  }));

  const breachRows = simulation.hourly.filter((pt) => pt.isSlaBreach);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h3 className="font-serif text-[20px] font-medium text-ink">
            24-Hour Elasticity &amp; Scale-Up Delay Simulation
          </h3>
          <p className="text-[13px] text-ink-soft">
            {simulation.unitLabel} ({simulation.capacityRps} req/s raw ·{" "}
            {simulation.effectiveCapacityRps} req/s at {Math.round(targetUtilisation * 100)}%
            target · {scaleUpDelayHours}h scale-up lag).
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-1.5 font-mono text-[11px] px-2.5 py-1 rounded-[2px] border shrink-0 ${
            simulation.slaBreachHours > 0
              ? "bg-vermilion-wash text-vermilion border-vermilion/30"
              : "bg-pine-wash text-pine border-pine/30"
          }`}
        >
          {simulation.slaBreachHours > 0 ? (
            <>
              <AlertTriangle className="w-3.5 h-3.5" />
              {simulation.slaBreachHours} SLA breach hr
              {simulation.slaBreachHours > 1 ? "s" : ""}
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3.5 h-3.5" /> Zero SLA breaches
            </>
          )}
        </div>
      </div>

      {/* Summary metrics strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            Fixed Peak Instances
          </div>
          <div className="font-mono text-[20px] font-semibold text-ink tabular-nums mt-0.5">
            {simulation.fixedPeakInstances}
          </div>
          <div className="text-[11px] text-ink-muted tabular-nums">
            {simulation.dailyInstanceHoursFixed} inst-hrs / day
          </div>
        </div>
        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            Elastic Avg Usage
          </div>
          <div className="font-mono text-[20px] font-semibold text-pine tabular-nums mt-0.5">
            {(simulation.dailyInstanceHoursElastic / 24).toFixed(1)}
          </div>
          <div className="text-[11px] text-ink-muted tabular-nums">
            {simulation.dailyInstanceHoursElastic} inst-hrs / day
          </div>
        </div>
        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            Over-Provision Waste
          </div>
          <div className="font-mono text-[20px] font-semibold text-vermilion tabular-nums mt-0.5">
            {simulation.overProvisioningWastePct.toFixed(1)}%
          </div>
          <div className="text-[11px] text-ink-muted">Idle vs fixed peak</div>
        </div>
        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            Saved by Scaling
          </div>
          <div className="font-mono text-[20px] font-semibold text-pine tabular-nums mt-0.5">
            {formatInr(simulation.moneySavedByScaling)}
          </div>
          <div className="text-[11px] text-ink-muted">Per 30-day month</div>
        </div>
      </div>

      {/* Composed Elasticity Chart */}
      <div className="h-[310px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
            <CartesianGrid strokeDasharray="2 3" stroke="#E2DDD3" vertical={false} />
            <XAxis
              dataKey="label"
              interval={2}
              tick={{ fill: "#4E555D", fontSize: 10, fontFamily: "var(--font-ibm-plex-mono)" }}
              axisLine={{ stroke: "#C9C2B5" }}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "#767D85", fontSize: 11, fontFamily: "var(--font-ibm-plex-mono)" }}
              axisLine={false}
              tickLine={false}
              width={36}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as (typeof chartData)[number];
                return (
                  <div className="bg-sheet border border-ink px-3.5 py-2.5 rounded-[2px] text-[12px] min-w-[215px]">
                    <div className="font-mono font-semibold text-ink border-b border-rule pb-1 mb-1.5 flex items-center justify-between">
                      <span>Hour {row.label}</span>
                      {row.isSlaBreach && (
                        <span className="text-[9px] uppercase bg-vermilion text-white px-1.5 py-0.5">
                          Breach
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 font-mono text-[11px] tabular-nums">
                      <div className="flex justify-between">
                        <span className="text-ink-soft">Traffic</span>
                        <span>{formatNumber(row.rps)} req/s</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-pine">Needed</span>
                        <span>{row.needed} inst.</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-navy">Serving (post-lag)</span>
                        <span>{row.serving} inst.</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-ink-muted">Fixed Peak</span>
                        <span>{row.fixedPeak} inst.</span>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-rule">
                        <span className="text-ink-soft">Utilisation</span>
                        <span>{row.utilisationPct.toFixed(0)}%</span>
                      </div>
                      {row.isSlaBreach && (
                        <div className="flex justify-between text-vermilion font-semibold">
                          <span>Effective shortfall</span>
                          <span>{formatNumber(row.shortfallRps)} req/s</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              }}
            />
            <Legend
              wrapperStyle={{
                fontSize: "11px",
                fontFamily: "var(--font-ibm-plex-mono)",
                paddingTop: "8px",
              }}
            />
            <ReferenceLine
              y={simulation.fixedPeakInstances}
              stroke="#D94826"
              strokeDasharray="5 4"
              strokeWidth={1.5}
              label={{
                value: `Fixed Peak (${simulation.fixedPeakInstances})`,
                position: "insideTopRight",
                fill: "#D94826",
                fontSize: 10,
                fontFamily: "var(--font-ibm-plex-mono)",
              }}
            />
            <Bar
              dataKey="breachBar"
              name="SLA Breach Hour"
              fill="rgba(217, 72, 38, 0.24)"
              stroke="#D94826"
              strokeWidth={1}
              maxBarSize={24}
              isAnimationActive={false}
            />
            <Area
              type="stepAfter"
              dataKey="needed"
              name="Instances Needed"
              fill="rgba(14, 77, 58, 0.14)"
              stroke="#0E4D3A"
              strokeWidth={2}
              isAnimationActive={false}
            />
            <Line
              type="stepAfter"
              dataKey="serving"
              name={`Serving (${scaleUpDelayHours}h lag)`}
              stroke="#1E4E79"
              strokeWidth={2}
              dot={false}
              strokeDasharray="3 2"
              isAnimationActive={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* SLA Breach Log Table */}
      <div className="border border-rule rounded-[2px] overflow-hidden">
        <div className="bg-ledger px-3 py-2 border-b border-rule flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-soft font-medium">
            SLA Breach Event Log ({breachRows.length})
          </span>
          <span className="font-mono text-[10px] text-ink-muted">
            Triggered when serving instances &lt; needed instances due to {scaleUpDelayHours}h boot delay
          </span>
        </div>
        {breachRows.length === 0 ? (
          <div className="p-4 text-[13px] text-pine bg-pine-wash/40">
            Traffic stays within active capacity every hour — zero SLA breaches recorded.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px] border-collapse font-mono tabular-nums">
              <thead>
                <tr className="bg-paper border-b border-rule text-left text-[10px] uppercase text-ink-muted">
                  <th className="py-2 px-3">Hour</th>
                  <th className="py-2 px-3 text-right">Traffic</th>
                  <th className="py-2 px-3 text-right">Serving</th>
                  <th className="py-2 px-3 text-right">Needed</th>
                  <th className="py-2 px-3 text-right">Shortfall</th>
                  <th className="py-2 px-3 text-right">Actual Util</th>
                </tr>
              </thead>
              <tbody>
                {breachRows.map((row) => (
                  <tr
                    key={row.hour}
                    className="border-b border-rule last:border-b-0 bg-vermilion-wash/35"
                  >
                    <td className="py-2 px-3 font-semibold text-vermilion">{row.label}</td>
                    <td className="py-2 px-3 text-right">{formatNumber(row.rps)} req/s</td>
                    <td className="py-2 px-3 text-right">{row.serving}</td>
                    <td className="py-2 px-3 text-right font-semibold">{row.needed}</td>
                    <td className="py-2 px-3 text-right text-vermilion">
                      +{formatNumber(row.shortfallRps)} req/s
                    </td>
                    <td className="py-2 px-3 text-right">{row.utilisationPct.toFixed(0)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
