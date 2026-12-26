"use client";

import { useCallback, useRef, useState } from "react";
import { ClipboardPaste, Minus, Plus, Equal } from "lucide-react";
import { cn, formatNumber } from "@/lib/format";

interface TrafficCurvePainterProps {
  values: number[];
  onChange: (next: number[]) => void;
  breachHours?: number[];
}

export function TrafficCurvePainter({
  values,
  onChange,
  breachHours = [],
}: TrafficCurvePainterProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const [hoveredHour, setHoveredHour] = useState<number | null>(null);
  const [showCsv, setShowCsv] = useState(false);
  const [csvDraft, setCsvDraft] = useState("");
  const [csvError, setCsvError] = useState<string | null>(null);

  const rawMax = Math.max(...values, 100);
  const ceiling = Math.max(100, Math.ceil(rawMax / 50) * 50);
  const breachSet = new Set(breachHours);
  const peakValue = Math.max(...values, 0);

  const updateHourFromPointer = useCallback(
    (hourIdx: number, clientY: number, rect: DOMRect) => {
      const ratio = 1 - (clientY - rect.top) / rect.height;
      const clamped = Math.max(0, Math.min(1, ratio));
      const newVal = Math.round((clamped * ceiling) / 5) * 5;
      const next = [...values];
      next[hourIdx] = Math.max(0, Math.min(20_000, newVal));
      onChange(next);
    },
    [ceiling, onChange, values]
  );

  const handlePointerMoveGlobal = useCallback(
    (clientX: number, clientY: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const relX = (clientX - rect.left) / rect.width;
      const idx = Math.max(0, Math.min(23, Math.floor(relX * 24)));
      setHoveredHour(idx);
      updateHourFromPointer(idx, clientY, rect);
    },
    [updateHourFromPointer]
  );

  const scaleAll = (factor: number) => {
    onChange(values.map((v) => Math.max(0, Math.min(20_000, Math.round(v * factor)))));
  };

  const flatten = () => {
    const avg = Math.max(10, Math.round(values.reduce((a, b) => a + b, 0) / 24));
    onChange(new Array<number>(24).fill(avg));
  };

  const applyCsv = () => {
    const parts = csvDraft
      .split(/[\s,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length !== 24) {
      setCsvError(`Expected 24 numbers, got ${parts.length}.`);
      return;
    }
    const nums = parts.map((p) => Number(p));
    if (nums.some((n) => !Number.isFinite(n) || n < 0 || n > 20_000)) {
      setCsvError("Every value must be a number between 0 and 20,000.");
      return;
    }
    setCsvError(null);
    onChange(nums);
    setShowCsv(false);
  };

  const activeHour = hoveredHour ?? values.findIndex((v) => v === peakValue);
  const activeValue = values[activeHour] ?? 0;

  return (
    <div className="space-y-3">
      {/* Header + Toolbar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <label className="text-[11px] font-mono uppercase tracking-[0.12em] text-ink-muted block">
            24-Hour Traffic Curve (req/s)
          </label>
          <p className="text-[12px] text-ink-soft mt-0.5">
            Click or drag across bars to sculpt load spikes.
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => scaleAll(0.75)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-rule bg-paper hover:bg-ledger rounded-[2px] text-ink-soft hover:text-ink transition-colors"
            title="Scale down by 25%"
          >
            <Minus className="w-3 h-3" /> 25%
          </button>
          <button
            type="button"
            onClick={() => scaleAll(1.25)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-rule bg-paper hover:bg-ledger rounded-[2px] text-ink-soft hover:text-ink transition-colors"
            title="Scale up by 25%"
          >
            <Plus className="w-3 h-3" /> 25%
          </button>
          <button
            type="button"
            onClick={flatten}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border border-rule bg-paper hover:bg-ledger rounded-[2px] text-ink-soft hover:text-ink transition-colors"
            title="Flatten to constant average"
          >
            <Equal className="w-3 h-3" /> Flat
          </button>
          <button
            type="button"
            onClick={() => {
              setCsvDraft(values.join(", "));
              setCsvError(null);
              setShowCsv((v) => !v);
            }}
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono border rounded-[2px] transition-colors",
              showCsv
                ? "border-pine bg-pine-wash text-pine"
                : "border-rule bg-paper hover:bg-ledger text-ink-soft hover:text-ink"
            )}
            title="Paste 24 CSV values"
          >
            <ClipboardPaste className="w-3 h-3" /> CSV
          </button>
        </div>
      </div>

      {/* Live readout strip */}
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[11px] font-mono bg-ledger/70 border border-rule px-2.5 py-1.5 rounded-[2px]">
        <span className="text-ink-soft">
          Hour{" "}
          <strong className="text-ink">
            {String(activeHour).padStart(2, "0")}:00
          </strong>{" "}
          —{" "}
          <strong className="text-ink tabular-nums">
            {formatNumber(activeValue)} req/s
          </strong>
          {breachSet.has(activeHour) && (
            <span className="ml-2 text-vermilion font-semibold">● SLA BREACH</span>
          )}
        </span>
        <span className="text-ink-muted tabular-nums">
          Scale max: {formatNumber(ceiling)} req/s
        </span>
      </div>

      {/* Interactive bar painter */}
      <div
        ref={containerRef}
        className="relative h-40 select-none touch-none bg-sheet border border-rule rounded-[2px] px-1.5 pt-2 pb-1 flex items-end gap-[3px] cursor-crosshair"
        onPointerDown={(e) => {
          isDraggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          handlePointerMoveGlobal(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = (e.clientX - rect.left) / rect.width;
          const idx = Math.max(0, Math.min(23, Math.floor(relX * 24)));
          setHoveredHour(idx);
          if (isDraggingRef.current) {
            handlePointerMoveGlobal(e.clientX, e.clientY);
          }
        }}
        onPointerUp={(e) => {
          isDraggingRef.current = false;
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        }}
        onPointerLeave={() => {
          if (!isDraggingRef.current) setHoveredHour(null);
        }}
      >
        {/* Horizontal subtle reference rules */}
        <div className="pointer-events-none absolute inset-x-0 top-1/4 border-t border-dashed border-rule/80" />
        <div className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-dashed border-rule/80" />
        <div className="pointer-events-none absolute inset-x-0 top-3/4 border-t border-dashed border-rule/80" />

        {values.map((val, hour) => {
          const pct = Math.max(2, (val / ceiling) * 100);
          const isBreach = breachSet.has(hour);
          const isPeak = val === peakValue && peakValue > 0;
          const isHovered = hoveredHour === hour;
          return (
            <div
              key={hour}
              className="relative flex-1 h-full flex items-end z-10"
            >
              <div
                className={cn(
                  "w-full rounded-t-[1px] transition-colors duration-75",
                  isBreach
                    ? "bg-vermilion/85"
                    : isPeak
                    ? "bg-pine"
                    : isHovered
                    ? "bg-ink"
                    : "bg-navy/70"
                )}
                style={{ height: `${pct}%` }}
              />
            </div>
          );
        })}
      </div>

      {/* Hour axis labels */}
      <div className="flex justify-between font-mono text-[10px] text-ink-muted px-1 tabular-nums">
        <span>00h</span>
        <span>04h</span>
        <span>08h</span>
        <span>12h</span>
        <span>16h</span>
        <span>20h</span>
        <span>23h</span>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[1px] bg-navy/70 inline-block" /> Normal hour
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[1px] bg-pine inline-block" /> Peak hour
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-[1px] bg-vermilion/85 inline-block" /> SLA breach (scale-up lag)
        </span>
      </div>

      {/* CSV drawer */}
      {showCsv && (
        <div className="bg-ledger/70 border border-rule p-3 rounded-[2px] space-y-2">
          <p className="text-[11px] font-mono text-ink-soft">
            Paste 24 comma- or space-separated hourly req/s values (00 to 23):
          </p>
          <textarea
            rows={2}
            value={csvDraft}
            onChange={(e) => setCsvDraft(e.target.value)}
            className="w-full bg-sheet border border-rule-strong rounded-[2px] px-2.5 py-1.5 font-mono text-[12px] text-ink focus:outline-none focus:border-pine"
          />
          {csvError && <p className="text-[12px] text-vermilion font-medium">{csvError}</p>}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCsv(false)}
              className="px-2.5 py-1 text-[12px] text-ink-soft hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={applyCsv}
              className="px-3 py-1 text-[12px] font-medium bg-pine text-paper rounded-[2px] hover:bg-pine-dark transition-colors"
            >
              Apply Curve
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
