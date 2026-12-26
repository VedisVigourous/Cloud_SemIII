"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { BreakEvenResult } from "@/lib/types";
import { formatInr, formatInrCompact } from "@/lib/format";

interface BreakEvenChartProps {
  breakEven: BreakEvenResult;
}

export function BreakEvenChart({ breakEven }: BreakEvenChartProps) {
  const bestCrossover = breakEven.crossoverVsOnDemand;
  const mixedCrossover = breakEven.crossoverVsMixed;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h3 className="font-serif text-[20px] font-medium text-ink">
            36-Month On-Premise Break-Even Analysis
          </h3>
          <p className="text-[13px] text-ink-soft">
            Cumulative total cost of ownership comparing{" "}
            <strong>{breakEven.onPremServersNeeded}</strong> dedicated on-premise server
            {breakEven.onPremServersNeeded > 1 ? "s" : ""} (
            {formatInrCompact(breakEven.onPremCapexTotal)} upfront CapEx +{" "}
            {formatInr(breakEven.onPremMonthlyOpex)}/mo upkeep, storage &amp; egress) vs cloud.
          </p>
        </div>

        <span className="font-mono text-[11px] bg-ledger border border-rule px-2.5 py-1 rounded-[2px] text-ink shrink-0">
          {bestCrossover
            ? `On-Prem beats IaaS OD at Mo ${bestCrossover}`
            : "Cloud cheaper for full 36 mo"}
        </span>
      </div>

      {/* Crossover KPI callouts */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            vs On-Demand IaaS
          </div>
          <div className="font-serif text-[24px] font-medium text-ink mt-0.5 tabular-nums">
            {bestCrossover ? `Month ${bestCrossover}` : "Never (≤36 mo)"}
          </div>
          <div className="text-[11px] text-ink-muted font-mono">
            {breakEven.exactMonthsVsOnDemand
              ? `Exact: ${breakEven.exactMonthsVsOnDemand.toFixed(1)} months`
              : "OpEx alone stays lower on cloud"}
          </div>
        </div>

        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            vs Mixed Plan
          </div>
          <div className="font-serif text-[24px] font-medium text-pine mt-0.5 tabular-nums">
            {mixedCrossover ? `Month ${mixedCrossover}` : "Never (≤36 mo)"}
          </div>
          <div className="text-[11px] text-ink-muted font-mono">
            {breakEven.exactMonthsVsMixed
              ? `Exact: ${breakEven.exactMonthsVsMixed.toFixed(1)} months`
              : "Cloud keeps CapEx at ₹0"}
          </div>
        </div>

        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            vs PaaS Platform
          </div>
          <div className="font-serif text-[24px] font-medium text-ochre mt-0.5 tabular-nums">
            {breakEven.crossoverVsPaas ? `Month ${breakEven.crossoverVsPaas}` : "Never (≤36 mo)"}
          </div>
          <div className="text-[11px] text-ink-muted font-mono">
            {breakEven.exactMonthsVsPaas
              ? `Exact: ${breakEven.exactMonthsVsPaas.toFixed(1)} months`
              : "Managed PaaS wins horizon"}
          </div>
        </div>
      </div>

      {/* Line chart */}
      <div className="h-[310px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={breakEven.series} margin={{ top: 14, right: 18, left: 6, bottom: 8 }}>
            <CartesianGrid strokeDasharray="2 3" stroke="#E2DDD3" vertical={false} />
            <XAxis
              dataKey="month"
              tickFormatter={(m) => `M${m}`}
              interval={5}
              tick={{ fill: "#4E555D", fontSize: 11, fontFamily: "var(--font-ibm-plex-mono)" }}
              axisLine={{ stroke: "#C9C2B5" }}
              tickLine={false}
            />
            <YAxis
              tickFormatter={(v) => formatInrCompact(Number(v))}
              tick={{ fill: "#767D85", fontSize: 11, fontFamily: "var(--font-ibm-plex-mono)" }}
              axisLine={false}
              tickLine={false}
              width={66}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as BreakEvenResult["series"][number];
                return (
                  <div className="bg-sheet border border-ink px-3.5 py-2.5 rounded-[2px] text-[12px] min-w-[210px]">
                    <div className="font-mono font-semibold text-ink border-b border-rule pb-1 mb-1.5">
                      Cumulative at Month {row.month}
                    </div>
                    <div className="space-y-1 font-mono text-[11px] tabular-nums">
                      <div className="flex justify-between gap-4">
                        <span className="text-iron">On-Premise</span>
                        <span>{formatInr(row.onPremise)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-navy">IaaS On-Demand</span>
                        <span>{formatInr(row.iaasOnDemand)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-pine">IaaS Mixed</span>
                        <span>{formatInr(row.iaasMixed)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-ochre">PaaS</span>
                        <span>{formatInr(row.paas)}</span>
                      </div>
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
            {bestCrossover && (
              <ReferenceLine
                x={bestCrossover}
                stroke="#D94826"
                strokeDasharray="4 4"
                label={{
                  value: `Break-even M${bestCrossover}`,
                  position: "insideTopLeft",
                  fill: "#D94826",
                  fontSize: 10,
                  fontFamily: "var(--font-ibm-plex-mono)",
                }}
              />
            )}
            <Line
              type="monotone"
              dataKey="onPremise"
              name="On-Premise (CapEx + OpEx)"
              stroke="#63696F"
              strokeWidth={2.5}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="iaasOnDemand"
              name="IaaS On-Demand"
              stroke="#1E4E79"
              strokeWidth={2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="iaasMixed"
              name="IaaS Mixed Plan"
              stroke="#0E4D3A"
              strokeWidth={2.2}
              dot={false}
              isAnimationActive={false}
            />
            <Line
              type="monotone"
              dataKey="paas"
              name="PaaS"
              stroke="#B87D1E"
              strokeWidth={1.8}
              strokeDasharray="5 3"
              dot={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
