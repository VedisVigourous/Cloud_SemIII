"use client";

import { RotateCcw, Save, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { SYSTEM_PARAMETERS } from "@/config/cloudwise";
import { estimateWorkload } from "@/lib/calculator";
import { cn, formatNumber } from "@/lib/format";
import { DEFAULT_WORKLOAD, WORKLOAD_TEMPLATES } from "@/lib/templates";
import type { PreferredVmOption, WorkloadInput } from "@/lib/types";
import { PdfExportButton } from "./PdfExportButton";
import { SaveScenarioModal } from "./SaveScenarioModal";
import { ScenarioResultView } from "./ScenarioResultView";
import { TrafficCurvePainter } from "./TrafficCurvePainter";

interface WorkbenchClientProps {
  initialWorkload?: WorkloadInput;
}

export function WorkbenchClient({ initialWorkload }: WorkbenchClientProps) {
  const [input, setInput] = useState<WorkloadInput>(initialWorkload ?? DEFAULT_WORKLOAD);
  const [saveOpen, setSaveOpen] = useState(false);

  const result = useMemo(() => estimateWorkload(input), [input]);

  const applyTemplate = (key: string) => {
    const found = WORKLOAD_TEMPLATES.find((t) => t.key === key);
    if (!found) return;
    setInput({
      ...found.input,
      trafficCurve: [...found.input.trafficCurve],
    });
  };

  const updateField = <K extends keyof WorkloadInput>(key: K, value: WorkloadInput[K]) => {
    setInput((prev) => ({ ...prev, [key]: value, templateKey: undefined }));
  };

  return (
    <div className="space-y-0">
      {/* Editorial Masthead Band */}
      <section className="border-b border-rule ledger-grid-bg">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-2xl">
              <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-pine font-medium">
                ABES Cloud Rate Card · Target {Math.round(SYSTEM_PARAMETERS.TARGET_UTILISATION * 100)}% · {SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS}h Scale-Up Lag
              </div>
              <h1 className="font-serif text-[32px] sm:text-[40px] font-medium tracking-tight leading-[1.06] text-ink">
                Decide <span className="italic text-pine">how</span> to run your workload before
                you spend a rupee.
              </h1>
              <p className="text-[14px] text-ink-soft leading-relaxed">
                Model 24-hour demand, compare IaaS, Reserved, Mixed, PaaS, SaaS &amp; On-Premise
                TCO, and spot SLA breaches caused by scale-up delay.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => applyTemplate("college-erp")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border border-rule-strong bg-sheet text-ink-soft hover:text-ink hover:border-ink rounded-[2px] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
              <PdfExportButton result={result} title={input.name || "CloudWise Report"} />
              <button
                type="button"
                onClick={() => setSaveOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium bg-pine text-paper hover:bg-pine-dark rounded-[2px] transition-colors cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> Save &amp; Share
              </button>
            </div>
          </div>

          {/* Template selector pills */}
          <div className="mt-5 pt-4 border-t border-rule flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted mr-1">
              Presets:
            </span>
            {WORKLOAD_TEMPLATES.map((tpl) => {
              const active = input.templateKey === tpl.key;
              return (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() => applyTemplate(tpl.key)}
                  className={cn(
                    "inline-flex items-center gap-2 px-3 py-1 text-[12px] border rounded-[2px] transition-colors cursor-pointer",
                    active
                      ? "bg-ink text-paper border-ink"
                      : "bg-sheet text-ink border-rule-strong hover:border-ink"
                  )}
                  title={tpl.summary}
                >
                  <span className="font-medium">{tpl.label}</span>
                  <span
                    className={cn(
                      "hidden sm:inline font-mono text-[10px]",
                      active ? "text-paper/75" : "text-ink-muted"
                    )}
                  >
                    {tpl.tag}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main 12-Col Workbench */}
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT 5-Col Input Ledger */}
          <aside className="lg:col-span-5 min-w-0 bg-sheet border border-rule border-t-[3px] border-t-ink rounded-[2px] p-4 sm:p-5 space-y-5 lg:sticky lg:top-[72px]">
            <div className="flex items-center justify-between border-b border-rule pb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-ink" />
                <h2 className="font-serif text-[20px] font-medium text-ink">
                  Workload Specification
                </h2>
              </div>
              <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                Peak {formatNumber(result.trafficSummary.peakRps)} req/s
              </span>
            </div>

            {/* Scenario Name */}
            <div className="space-y-1">
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted block">
                Workload Label
              </label>
              <input
                type="text"
                value={input.name ?? ""}
                onChange={(e) => setInput((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. ABES Exam Portal"
                className="w-full bg-paper border border-rule-strong rounded-[2px] px-3 py-1.5 text-[14px] text-ink focus:outline-none focus:border-pine"
              />
            </div>

            {/* Users Slider */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                  Active Users (for SaaS)
                </label>
                <input
                  type="number"
                  min={1}
                  max={100000}
                  value={input.users}
                  onChange={(e) =>
                    updateField("users", Math.max(1, Math.min(100000, Number(e.target.value) || 1)))
                  }
                  className="w-24 text-right font-mono text-[13px] tabular-nums bg-paper border border-rule-strong rounded-[2px] px-2 py-0.5 text-ink focus:outline-none focus:border-pine"
                />
              </div>
              <input
                type="range"
                min={10}
                max={3000}
                step={10}
                value={Math.min(input.users, 3000)}
                onChange={(e) => updateField("users", Number(e.target.value))}
                className="ledger-range"
              />
            </div>

            {/* Storage & Egress 2-col */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted block">
                  Storage (GB)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500000}
                  value={input.storageGb}
                  onChange={(e) =>
                    updateField("storageGb", Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full font-mono text-[13px] tabular-nums bg-paper border border-rule-strong rounded-[2px] px-2.5 py-1.5 text-ink focus:outline-none focus:border-pine"
                />
                <span className="font-mono text-[10px] text-ink-muted">₹2 / GB-month</span>
              </div>

              <div className="space-y-1.5">
                <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted block">
                  Data Out (GB/mo)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500000}
                  value={input.transferOutGb}
                  onChange={(e) =>
                    updateField("transferOutGb", Math.max(0, Number(e.target.value) || 0))
                  }
                  className="w-full font-mono text-[13px] tabular-nums bg-paper border border-rule-strong rounded-[2px] px-2.5 py-1.5 text-ink focus:outline-none focus:border-pine"
                />
                <span className="font-mono text-[10px] text-ink-muted">₹5 / GB egress</span>
              </div>
            </div>

            {/* Interactive 24-Hour Curve Painter */}
            <div className="pt-2 border-t border-rule">
              <TrafficCurvePainter
                values={input.trafficCurve}
                onChange={(next) => updateField("trafficCurve", next)}
                breachHours={result.elasticity.breachHourIndices}
              />
            </div>

            {/* VM Size Selector */}
            <div className="space-y-1.5 pt-2 border-t border-rule">
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted block">
                IaaS VM Tier
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { key: "auto", label: "Auto Best" },
                    { key: "small", label: "Small" },
                    { key: "medium", label: "Medium" },
                    { key: "large", label: "Large" },
                  ] as Array<{ key: PreferredVmOption; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => updateField("preferredVmSize", opt.key)}
                    className={cn(
                      "px-2 py-1.5 text-[11px] font-mono border rounded-[2px] transition-colors cursor-pointer",
                      input.preferredVmSize === opt.key
                        ? "bg-pine text-paper border-pine"
                        : "bg-paper text-ink-soft border-rule hover:border-ink"
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Architectural Requirement Toggles */}
            <div className="space-y-2 pt-2 border-t border-rule">
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted block">
                Constraints &amp; Governance
              </label>

              {[
                {
                  key: "needsOsControl" as const,
                  title: "Requires OS / root-level control",
                  hint: "Custom kernel, packages, or low-level networking → forces IaaS.",
                },
                {
                  key: "dataMustStayOnCampus" as const,
                  title: "Data must stay on ABES campus",
                  hint: "Triggers Private (steady) or Hybrid (spiky / high egress) model.",
                },
                {
                  key: "communityMode" as const,
                  title: "Shared multi-college consortium",
                  hint: "Routes non-campus shared workloads to Community deployment.",
                },
                {
                  key: "applyRatesToSaas" as const,
                  title: "Charge extra storage/egress on SaaS",
                  hint: "Off = bundled in ₹150/user fee (default cloud convention).",
                },
              ].map((toggle) => {
                const checked = input[toggle.key];
                return (
                  <button
                    key={toggle.key}
                    type="button"
                    onClick={() => updateField(toggle.key, !checked)}
                    className={cn(
                      "w-full flex items-start justify-between gap-3 p-2.5 border rounded-[2px] text-left transition-colors cursor-pointer",
                      checked
                        ? "bg-pine-wash/55 border-pine/40"
                        : "bg-paper/70 border-rule hover:border-rule-strong"
                    )}
                  >
                    <div className="space-y-0.5">
                      <div className="text-[13px] font-medium text-ink">{toggle.title}</div>
                      <div className="text-[11px] text-ink-muted leading-snug">{toggle.hint}</div>
                    </div>
                    <span
                      className={cn(
                        "mt-0.5 w-8 h-4 rounded-full p-0.5 transition-colors shrink-0 flex items-center",
                        checked ? "bg-pine justify-end" : "bg-rule-strong justify-start"
                      )}
                    >
                      <span className="w-3 h-3 rounded-full bg-sheet" />
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* RIGHT 7-Col Live Analysis Cockpit */}
          <div className="lg:col-span-7 min-w-0">
            <ScenarioResultView result={result} />
          </div>
        </div>
      </div>

      <SaveScenarioModal open={saveOpen} onClose={() => setSaveOpen(false)} inputs={input} />
    </div>
  );
}
