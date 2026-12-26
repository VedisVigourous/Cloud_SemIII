"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { Activity, BarChart3, Layers, TrendingUp } from "lucide-react";
import { cn, formatInr, formatInrCompact } from "@/lib/format";
import type { EstimateResult } from "@/lib/types";
import { BreakEvenChart } from "./BreakEvenChart";
import { CostComparisonChart } from "./CostComparisonChart";
import { ElasticityChart } from "./ElasticityChart";
import { MixedPlanChart } from "./MixedPlanChart";
import { RecommendationCard } from "./RecommendationCard";

type AnalysisTab = "costs" | "elasticity" | "breakeven" | "mixed";

const TABS: Array<{ id: AnalysisTab; label: string; icon: typeof BarChart3; badge?: string }> = [
  { id: "costs", label: "Cost Comparison", icon: BarChart3 },
  { id: "elasticity", label: "Elasticity Simulator", icon: Activity },
  { id: "breakeven", label: "Break-Even (36 Mo)", icon: TrendingUp, badge: "Bonus" },
  { id: "mixed", label: "Mixed Plan Optimizer", icon: Layers, badge: "Bonus" },
];

interface ScenarioResultViewProps {
  result: EstimateResult;
}

export function ScenarioResultView({ result }: ScenarioResultViewProps) {
  const [activeTab, setActiveTab] = useState<AnalysisTab>("costs");

  const lowestOption = result.costComparison.find((o) => o.isLowest);

  return (
    <div className="space-y-5">
      {/* Hero Recommendation Card */}
      <RecommendationCard
        recommendation={result.recommendation}
        peakToAvgRatio={result.trafficSummary.peakToAvgRatio}
      />

      {/* 4-KPI Ledger Ticker Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 border border-rule bg-sheet rounded-[2px] divide-y xl:divide-y-0 divide-x divide-rule">
        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Lowest Monthly Cost
          </div>
          <div className="font-serif text-[24px] font-medium text-ink mt-1 tabular-nums leading-none">
            {formatInr(lowestOption?.total ?? 0)}
          </div>
          <div className="font-mono text-[11px] text-pine mt-1.5 truncate">
            {lowestOption?.label}
          </div>
        </div>

        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Over-Provision Waste
          </div>
          <div className="font-serif text-[24px] font-medium text-ink mt-1 tabular-nums leading-none">
            {result.elasticity.overProvisioningWastePct.toFixed(1)}%
          </div>
          <div className="font-mono text-[11px] text-ink-muted mt-1.5">
            vs fixed peak ({result.elasticity.fixedPeakInstances} inst.)
          </div>
        </div>

        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Scaling Savings / Mo
          </div>
          <div className="font-serif text-[24px] font-medium text-pine mt-1 tabular-nums leading-none">
            {formatInrCompact(result.elasticity.moneySavedByScaling)}
          </div>
          <div className="font-mono text-[11px] text-ink-muted mt-1.5 tabular-nums">
            {formatInr(result.elasticity.moneySavedByScaling)} saved
          </div>
        </div>

        <div className="p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            SLA Breach Hours
          </div>
          <div
            className={cn(
              "font-serif text-[24px] font-medium mt-1 tabular-nums leading-none",
              result.elasticity.slaBreachHours > 0 ? "text-vermilion" : "text-pine"
            )}
          >
            {result.elasticity.slaBreachHours}{" "}
            <span className="font-mono text-[12px] font-normal text-ink-muted">/ 24h</span>
          </div>
          <div className="font-mono text-[11px] text-ink-muted mt-1.5">
            {result.elasticity.slaBreachHours > 0
              ? `At ${result.elasticity.breachHourIndices
                  .slice(0, 4)
                  .map((h) => `${String(h).padStart(2, "0")}h`)
                  .join(", ")}${result.elasticity.breachHourIndices.length > 4 ? "…" : ""}`
              : "Zero boot-lag breaches"}
          </div>
        </div>
      </div>

      {/* Tabbed Analysis Sheet */}
      <section className="bg-sheet border border-rule rounded-[2px] overflow-hidden">
        <div
          className="flex overflow-x-auto border-b border-rule bg-ledger/50 px-2 sm:px-4"
          role="tablist"
          aria-label="Analysis views"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative flex items-center gap-1.5 px-3 sm:px-4 py-3 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer",
                  active ? "text-pine" : "text-ink-soft hover:text-ink"
                )}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span className="font-mono text-[9px] uppercase tracking-[0.06em] bg-pine-wash text-pine px-1 py-0.5 rounded-[1px]">
                    {tab.badge}
                  </span>
                )}
                {active && (
                  <motion.span
                    layoutId="analysisTabUnderline"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-pine"
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="p-4 sm:p-6">
          {activeTab === "costs" && <CostComparisonChart options={result.costComparison} />}
          {activeTab === "elasticity" && (
            <ElasticityChart
              simulation={result.elasticity}
              scaleUpDelayHours={result.config.scaleUpDelayHours}
              targetUtilisation={result.config.targetUtilisation}
            />
          )}
          {activeTab === "breakeven" && <BreakEvenChart breakEven={result.breakEven} />}
          {activeTab === "mixed" && <MixedPlanChart mixedPlan={result.mixedPlan} />}
        </div>
      </section>
    </div>
  );
}
