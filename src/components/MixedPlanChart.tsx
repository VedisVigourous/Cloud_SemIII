"use client";

import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  ReferenceDot,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { MixedPlanResult } from "@/lib/types";
import { cn, formatInr, formatInrCompact } from "@/lib/format";

interface MixedPlanChartProps {
  mixedPlan: MixedPlanResult;
}

export function MixedPlanChart({ mixedPlan }: MixedPlanChartProps) {
  const optimalPoint = mixedPlan.curve.find((p) => p.isOptimal);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h3 className="font-serif text-[20px] font-medium text-ink">
            Mixed Plan Optimizer (Reserved Base + On-Demand Peak)
          </h3>
          <p className="text-[13px] text-ink-soft">
            Evaluates every integer reserved count from <span className="font-mono">0</span> to{" "}
            <span className="font-mono">{mixedPlan.peakInstances}</span> across Small, Medium &amp;
            Large VMs to locate the global minimum monthly bill.
          </p>
        </div>

        <span className="font-mono text-[11px] bg-pine-wash text-pine border border-pine/30 px-2.5 py-1 rounded-[2px] shrink-0">
          Optimal: {mixedPlan.reservedInstances} Res. + {mixedPlan.maxBurstInstances} Burst
        </span>
      </div>

      {/* Optimal split ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-pine-wash/60 border border-pine/30 p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-pine">
            Winning Mix ({mixedPlan.vmLabel})
          </div>
          <div className="font-serif text-[26px] font-medium text-ink mt-0.5 tabular-nums">
            {formatInr(mixedPlan.totalMonthly)}
          </div>
          <div className="text-[11px] font-mono text-ink-soft">
            {mixedPlan.reservedInstances} reserved · up to {mixedPlan.maxBurstInstances} on-demand
          </div>
        </div>
        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            Savings vs Pure On-Demand
          </div>
          <div className="font-mono text-[20px] font-semibold text-pine mt-1 tabular-nums">
            {formatInr(mixedPlan.savingsVsOnDemand)}
          </div>
          <div className="text-[11px] text-ink-muted tabular-nums">
            {mixedPlan.savingsPctVsOnDemand.toFixed(1)}% lower total bill
          </div>
        </div>
        <div className="bg-paper border border-rule p-3 rounded-[2px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
            Savings vs Pure Reserved
          </div>
          <div className="font-mono text-[20px] font-semibold text-pine mt-1 tabular-nums">
            {formatInr(mixedPlan.savingsVsReserved)}
          </div>
          <div className="text-[11px] text-ink-muted">Avoids paying idle 720h peaks</div>
        </div>
      </div>

      {/* Curve chart */}
      <div className="h-[290px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={mixedPlan.curve} margin={{ top: 14, right: 16, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="2 3" stroke="#E2DDD3" vertical={false} />
            <XAxis
              dataKey="reservedInstances"
              label={{
                value: "Reserved Base Instances (r)",
                position: "insideBottom",
                offset: -4,
                fill: "#767D85",
                fontSize: 10,
                fontFamily: "var(--font-ibm-plex-mono)",
              }}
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
                const row = payload[0].payload as MixedPlanResult["curve"][number];
                return (
                  <div className="bg-sheet border border-ink px-3.5 py-2.5 rounded-[2px] text-[12px] min-w-[205px]">
                    <div className="font-mono font-semibold text-ink border-b border-rule pb-1 mb-1.5 flex justify-between">
                      <span>{row.reservedInstances} Reserved Base</span>
                      {row.isOptimal && (
                        <span className="text-[9px] uppercase bg-pine text-paper px-1">Best</span>
                      )}
                    </div>
                    <div className="space-y-1 font-mono text-[11px] tabular-nums">
                      <div className="flex justify-between gap-4">
                        <span className="text-teal">Reserved Base</span>
                        <span>{formatInr(row.reservedMonthly)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-ochre">Burst On-Demand</span>
                        <span>{formatInr(row.burstMonthly)}</span>
                      </div>
                      <div className="flex justify-between gap-4 pt-1 border-t border-rule font-semibold text-ink">
                        <span>Total Monthly</span>
                        <span>{formatInr(row.totalMonthly)}</span>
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
                paddingTop: "10px",
              }}
            />
            <Area
              type="monotone"
              dataKey="reservedMonthly"
              name="Reserved Compute"
              stackId="cost"
              fill="rgba(59, 122, 140, 0.25)"
              stroke="#3B7A8C"
              strokeWidth={1.6}
              isAnimationActive={false}
            />
            <Area
              type="monotone"
              dataKey="burstMonthly"
              name="Burst On-Demand"
              stackId="cost"
              fill="rgba(184, 125, 30, 0.25)"
              stroke="#B87D1E"
              strokeWidth={1.6}
              isAnimationActive={false}
            />
            <ReferenceLine
              x={mixedPlan.reservedInstances}
              stroke="#0E4D3A"
              strokeDasharray="4 3"
              strokeWidth={1.6}
            />
            {optimalPoint && (
              <ReferenceDot
                x={optimalPoint.reservedInstances}
                y={optimalPoint.computeMonthly}
                r={5}
                fill="#0E4D3A"
                stroke="#FFFFFF"
                strokeWidth={2}
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* All VM sizes comparison mini-ledger */}
      <div className="overflow-x-auto border border-rule rounded-[2px]">
        <table className="w-full text-[12px] border-collapse font-mono tabular-nums">
          <thead>
            <tr className="bg-ledger border-b border-rule text-left text-[10px] uppercase tracking-[0.08em] text-ink-muted">
              <th className="py-2 px-3">VM Size</th>
              <th className="py-2 px-3 text-right">Optimal Split</th>
              <th className="py-2 px-3 text-right">Pure OD</th>
              <th className="py-2 px-3 text-right">Pure Res.</th>
              <th className="py-2 px-3 text-right">Best Mixed</th>
            </tr>
          </thead>
          <tbody>
            {mixedPlan.allSizesSummary.map((row) => {
              const isWinner = row.vmSize === mixedPlan.vmSize;
              return (
                <tr
                  key={row.vmSize}
                  className={cn(
                    "border-b border-rule last:border-b-0",
                    isWinner ? "bg-pine-wash/50 font-semibold" : "bg-sheet"
                  )}
                >
                  <td className="py-2 px-3 text-ink">
                    {row.vmLabel}
                    {isWinner && (
                      <span className="ml-2 text-[9px] uppercase bg-pine text-paper px-1 py-0.5 font-normal">
                        Global Min
                      </span>
                    )}
                  </td>
                  <td className="py-2 px-3 text-right text-ink-soft">
                    {row.reservedInstances}R + {row.maxBurstInstances}B
                  </td>
                  <td className="py-2 px-3 text-right text-ink-soft">
                    {formatInr(row.onDemandTotal)}
                  </td>
                  <td className="py-2 px-3 text-right text-ink-soft">
                    {formatInr(row.reservedTotal)}
                  </td>
                  <td className="py-2 px-3 text-right text-pine">
                    {formatInr(row.totalMonthly)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
