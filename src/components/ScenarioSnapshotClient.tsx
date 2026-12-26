"use client";

import { ArrowLeft, ArrowLeftRight, Check, Copy } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { PdfExportButton } from "@/components/PdfExportButton";
import { ScenarioResultView } from "@/components/ScenarioResultView";
import { formatNumber, formatRelativeDate } from "@/lib/format";
import type { SavedScenarioRecord } from "@/lib/types";

interface ScenarioSnapshotClientProps {
  scenario: SavedScenarioRecord;
}

export function ScenarioSnapshotClient({ scenario }: ScenarioSnapshotClientProps) {
  const [copied, setCopied] = useState(false);

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    toast.success("Shareable URL copied");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top breadcrumb + actions */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rule pb-5">
        <div className="space-y-2">
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-muted hover:text-pine transition-colors"
          >
            <ArrowLeft className="w-3 h-3" /> Back to Saved Scenarios
          </Link>
          <h1 className="font-serif text-[32px] sm:text-[38px] font-medium tracking-tight text-ink leading-tight">
            {scenario.name}
          </h1>
          {scenario.description && (
            <p className="text-[14px] text-ink-soft max-w-2xl">{scenario.description}</p>
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] text-ink-muted pt-1">
            <span>ID: {scenario.id}</span>
            <span>Saved: {formatRelativeDate(scenario.createdAt)}</span>
            <span>{formatNumber(scenario.inputs.users)} users</span>
            <span>{formatNumber(scenario.inputs.storageGb)} GB storage</span>
            <span>{formatNumber(scenario.inputs.transferOutGb)} GB egress</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border border-rule-strong bg-sheet hover:border-ink rounded-[2px] cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-pine" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied URL" : "Copy Share Link"}
          </button>
          <Link
            href={`/compare?a=${scenario.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border border-rule-strong bg-sheet hover:border-pine hover:text-pine rounded-[2px]"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" /> Compare
          </Link>
          <PdfExportButton result={scenario.result} title={scenario.name} />
        </div>
      </div>

      {/* Main result view */}
      <ScenarioResultView result={scenario.result} />

      {/* Input Snapshot Ledger */}
      <section className="bg-sheet border border-rule rounded-[2px] p-5 space-y-3">
        <h3 className="font-serif text-[18px] font-medium text-ink">
          Recorded 24-Hour Traffic Inputs (req/s)
        </h3>
        <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5 font-mono text-[11px] tabular-nums">
          {scenario.inputs.trafficCurve.map((val, h) => (
            <div
              key={h}
              className="bg-paper border border-rule rounded-[2px] px-2 py-1.5 text-center"
            >
              <div className="text-[9px] text-ink-muted">{String(h).padStart(2, "0")}h</div>
              <div className="font-medium text-ink">{val}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
