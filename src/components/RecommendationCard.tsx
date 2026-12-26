"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, Info } from "lucide-react";
import type { RecommendationResult } from "@/lib/types";
import { formatInr } from "@/lib/format";

interface RecommendationCardProps {
  recommendation: RecommendationResult;
  peakToAvgRatio: number;
}

export function RecommendationCard({
  recommendation,
  peakToAvgRatio,
}: RecommendationCardProps) {
  return (
    <section className="bg-sheet border border-rule border-t-[3px] border-t-pine rounded-[2px] p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-pine bg-pine-wash px-2 py-0.5 rounded-[2px] font-medium">
              <CheckCircle2 className="w-3 h-3" /> Recommended Architecture
            </span>
            {recommendation.triggeredRuleIds.map((ruleId) => (
              <Link
                key={ruleId}
                href="/how-we-decide"
                className="font-mono text-[10px] tracking-[0.06em] text-ink-muted border border-rule bg-paper hover:border-pine hover:text-pine px-1.5 py-0.5 rounded-[2px] transition-colors"
              >
                {ruleId}
              </Link>
            ))}
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-serif text-[28px] sm:text-[32px] font-medium leading-[1.1] tracking-tight text-ink">
              {recommendation.deploymentModel}{" "}
              <span className="italic text-pine">{recommendation.serviceModel}</span>
            </h2>
            <span className="text-[13px] font-mono text-ink-soft">
              · {recommendation.recommendedPlanLabel}
            </span>
          </div>

          <p className="text-[14px] leading-relaxed text-ink-soft">
            {recommendation.headlineReason}
          </p>
        </div>

        {/* Right price anchor */}
        <div className="sm:text-right shrink-0 border-t sm:border-t-0 sm:border-l border-rule pt-3 sm:pt-0 sm:pl-6 min-w-[165px]">
          <div className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-muted">
            Estimated Monthly
          </div>
          <div className="font-serif text-[34px] sm:text-[38px] font-medium text-ink leading-none mt-1 tabular-nums">
            {formatInr(recommendation.monthlyEstimate)}
          </div>
          <div className="font-mono text-[11px] text-ink-muted mt-1.5 tabular-nums">
            30 days · 720h · {peakToAvgRatio.toFixed(1)}× peak/avg
          </div>
        </div>
      </div>

      {/* Tradeoff footer strip */}
      <div className="mt-4 pt-3 border-t border-rule flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]">
        <p className="text-ink-soft flex items-start gap-1.5">
          <Info className="w-3.5 h-3.5 text-ink-muted shrink-0 mt-0.5" />
          <span>{recommendation.tradeoffNote}</span>
        </p>
        <Link
          href="/how-we-decide"
          className="inline-flex items-center gap-1 font-mono text-[11px] text-pine hover:underline shrink-0"
        >
          See full decision rules <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </section>
  );
}
