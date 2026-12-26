"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CostBreakdownOption } from "@/lib/types";
import { cn, formatInr, formatInrCompact } from "@/lib/format";

interface CostComparisonChartProps {
  options: CostBreakdownOption[];
}

export function CostComparisonChart({ options }: CostComparisonChartProps) {
  const data = options.map((opt) => ({
    name: opt.shortLabel,
    fullLabel: opt.label,
    compute: opt.compute,
    storage: opt.storage,
    transfer: opt.transfer,
    total: opt.total,
    isRecommended: opt.isRecommended,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h3 className="font-serif text-[20px] font-medium text-ink">
            30-Day Monthly Cost Ledger
          </h3>
          <p className="text-[13px] text-ink-soft">
            Stacked breakdown of compute, storage (₹2/GB-mo), and data egress (₹5/GB) across ABES Cloud models.
          </p>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted shrink-0 whitespace-nowrap">
          * Optimal Res. + Burst
        </span>
      </div>

      {/* Stacked bar chart */}
      <div className="h-[300px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 8 }}>
            <CartesianGrid strokeDasharray="2 3" stroke="#E2DDD3" vertical={false} />
            <XAxis
              dataKey="name"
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
              cursor={{ fill: "rgba(14, 77, 58, 0.05)" }}
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const row = payload[0].payload as (typeof data)[number];
                return (
                  <div className="bg-sheet border border-ink px-3.5 py-2.5 rounded-[2px] text-[12px] min-w-[205px]">
                    <div className="font-medium text-ink border-b border-rule pb-1 mb-1.5 flex items-center justify-between gap-2">
                      <span>{row.fullLabel}</span>
                      {row.isRecommended && (
                        <span className="font-mono text-[9px] uppercase bg-pine-wash text-pine px-1 py-0.5">
                          Rec
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 font-mono text-[11px] tabular-nums">
                      <div className="flex justify-between gap-4">
                        <span className="text-pine">Compute</span>
                        <span>{formatInr(row.compute)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-ochre">Storage</span>
                        <span>{formatInr(row.storage)}</span>
                      </div>
                      <div className="flex justify-between gap-4">
                        <span className="text-teal">Transfer Out</span>
                        <span>{formatInr(row.transfer)}</span>
                      </div>
                      <div className="flex justify-between gap-4 pt-1 border-t border-rule font-semibold text-ink">
                        <span>Total / mo</span>
                        <span>{formatInr(row.total)}</span>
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
            <Bar dataKey="compute" name="Compute" stackId="a" fill="#0E4D3A" maxBarSize={54} isAnimationActive={false} />
            <Bar dataKey="storage" name="Storage" stackId="a" fill="#B87D1E" maxBarSize={54} isAnimationActive={false} />
            <Bar
              dataKey="transfer"
              name="Transfer Out"
              stackId="a"
              fill="#3B7A8C"
              radius={[2, 2, 0, 0]}
              maxBarSize={54}
              isAnimationActive={false}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Ledger Table */}
      <div className="overflow-x-auto border border-rule rounded-[2px]">
        <table className="w-full text-[13px] border-collapse">
          <thead>
            <tr className="bg-ledger border-b border-rule-strong text-left font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted">
              <th className="py-2.5 px-3 font-medium">Model / Plan</th>
              <th className="py-2.5 px-3 font-medium text-right">Compute</th>
              <th className="py-2.5 px-3 font-medium text-right">Storage</th>
              <th className="py-2.5 px-3 font-medium text-right">Transfer</th>
              <th className="py-2.5 px-3 font-medium text-right">Monthly Total</th>
            </tr>
          </thead>
          <tbody>
            {options.map((opt) => (
              <tr
                key={opt.key}
                className={cn(
                  "border-b border-rule last:border-b-0 transition-colors",
                  opt.isRecommended ? "bg-pine-wash/55" : "bg-sheet hover:bg-paper/70"
                )}
              >
                <td className="py-2.5 px-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-ink">{opt.label}</span>
                    {opt.isRecommended && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.08em] bg-pine text-paper px-1.5 py-0.5 rounded-[1px]">
                        Recommended
                      </span>
                    )}
                    {opt.isLowest && !opt.isRecommended && (
                      <span className="font-mono text-[9px] uppercase tracking-[0.08em] border border-pine text-pine px-1.5 py-0.5 rounded-[1px]">
                        Lowest Cost
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-ink-muted mt-0.5">{opt.detailNote}</div>
                </td>
                <td className="py-2.5 px-3 text-right font-mono text-[12px] tabular-nums text-ink-soft whitespace-nowrap">
                  {formatInr(opt.compute)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono text-[12px] tabular-nums text-ink-soft whitespace-nowrap">
                  {formatInr(opt.storage)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono text-[12px] tabular-nums text-ink-soft whitespace-nowrap">
                  {formatInr(opt.transfer)}
                </td>
                <td className="py-2.5 px-3 text-right font-mono text-[13px] font-semibold tabular-nums text-ink whitespace-nowrap">
                  {formatInr(opt.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
