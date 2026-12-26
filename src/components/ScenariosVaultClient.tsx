"use client";

import { ArrowLeftRight, Check, Copy, ExternalLink, Search, Trash2, Database } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { cn, formatInr, formatNumber, formatRelativeDate } from "@/lib/format";
import type { SavedScenarioSummary } from "@/lib/types";

interface ScenariosVaultClientProps {
  initialScenarios: SavedScenarioSummary[];
  dbError: string | null;
}

export function ScenariosVaultClient({
  initialScenarios,
  dbError,
}: ScenariosVaultClientProps) {
  const router = useRouter();
  const [scenarios, setScenarios] = useState(initialScenarios);
  const [query, setQuery] = useState("");
  const [serviceFilter, setServiceFilter] = useState<string>("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scenarios.filter((s) => {
      const matchesService = serviceFilter === "ALL" || s.recommendedService === serviceFilter;
      const matchesQuery =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.recommendedDeployment.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q);
      return matchesService && matchesQuery;
    });
  }, [query, scenarios, serviceFilter]);

  const toggleCompare = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const handleCopy = async (id: string) => {
    const url = `${window.location.origin}/scenario/${id}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    toast.success("Shareable link copied");
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete "${name}" from the cloud database?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        toast.error(data?.error || "Delete failed.");
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      toast.success("Scenario deleted");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Masthead */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-rule pb-5">
        <div className="space-y-1.5">
          <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-pine font-medium">
            Neon Serverless Postgres · Persistent Vault
          </div>
          <h1 className="font-serif text-[32px] sm:text-[36px] font-medium tracking-tight text-ink leading-none">
            Saved Scenarios
          </h1>
          <p className="text-[14px] text-ink-soft">
            Every saved estimate gets a permanent shareable URL (<span className="font-mono text-[12px]">/scenario/&#123;id&#125;</span>) and survives redeploys.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedIds.length === 2 && (
            <button
              type="button"
              onClick={() => router.push(`/compare?a=${selectedIds[0]}&b=${selectedIds[1]}`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-medium bg-ink text-paper hover:bg-pine rounded-[2px] transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Compare Selected (2)
            </button>
          )}
          <Link
            href="/"
            className="inline-flex items-center px-3.5 py-2 text-[12px] font-medium bg-pine text-paper hover:bg-pine-dark rounded-[2px] transition-colors"
          >
            + New Estimate
          </Link>
        </div>
      </div>

      {/* DB unconfigured notice */}
      {dbError && (
        <div className="bg-vermilion-wash border border-vermilion/30 p-4 rounded-[2px] flex items-start gap-3">
          <Database className="w-5 h-5 text-vermilion shrink-0 mt-0.5" />
          <div className="space-y-1 text-[13px]">
            <div className="font-semibold text-vermilion">Database connection required</div>
            <p className="text-ink-soft">{dbError}</p>
            <p className="font-mono text-[11px] text-ink-muted">
              Set <code>DATABASE_URL</code> and run <code>npm run db:init</code> to create &amp; seed the <code>scenarios</code> table.
            </p>
          </div>
        </div>
      )}

      {/* Search + filter strip */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, deployment model, or ID..."
            className="w-full bg-sheet border border-rule-strong rounded-[2px] pl-9 pr-3 py-2 text-[13px] text-ink focus:outline-none focus:border-pine"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {["ALL", "IaaS", "PaaS", "SaaS"].map((svc) => (
            <button
              key={svc}
              type="button"
              onClick={() => setServiceFilter(svc)}
              className={cn(
                "px-3 py-1.5 text-[11px] font-mono border rounded-[2px] transition-colors cursor-pointer",
                serviceFilter === svc
                  ? "bg-ink text-paper border-ink"
                  : "bg-sheet text-ink-soft border-rule hover:border-ink"
              )}
            >
              {svc}
            </button>
          ))}
        </div>
      </div>

      {/* Compare helper notice */}
      {scenarios.length >= 2 && selectedIds.length < 2 && (
        <p className="text-[12px] font-mono text-ink-muted">
          Tip: select any two cards below to compare them side-by-side ({selectedIds.length}/2 selected).
        </p>
      )}

      {/* Cards Grid */}
      {filtered.length === 0 ? (
        <div className="bg-sheet border border-rule rounded-[2px] p-10 text-center space-y-2">
          <p className="font-serif text-[20px] text-ink">No saved scenarios yet</p>
          <p className="text-[13px] text-ink-soft">
            Save a workload from the{" "}
            <Link href="/" className="text-pine underline">
              Workbench
            </Link>{" "}
            to generate a shareable link.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => {
            const isSelected = selectedIds.includes(s.id);
            return (
              <article
                key={s.id}
                className={cn(
                  "bg-sheet border rounded-[2px] p-5 flex flex-col justify-between gap-4 transition-colors",
                  isSelected
                    ? "border-pine ring-1 ring-pine"
                    : "border-rule hover:border-rule-strong"
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] uppercase tracking-[0.08em] bg-pine-wash text-pine px-1.5 py-0.5 rounded-[1px]">
                        {s.recommendedDeployment} {s.recommendedService}
                      </span>
                      {s.slaBreachHours > 0 ? (
                        <span className="font-mono text-[10px] bg-vermilion-wash text-vermilion px-1.5 py-0.5 rounded-[1px]">
                          {s.slaBreachHours}h breach
                        </span>
                      ) : (
                        <span className="font-mono text-[10px] bg-ledger text-ink-muted px-1.5 py-0.5 rounded-[1px]">
                          0 breaches
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompare(s.id)}
                      className={cn(
                        "font-mono text-[10px] px-2 py-0.5 border rounded-[1px] cursor-pointer shrink-0",
                        isSelected
                          ? "bg-pine text-paper border-pine"
                          : "bg-paper text-ink-muted border-rule hover:border-ink"
                      )}
                    >
                      {isSelected ? "Selected" : "Compare"}
                    </button>
                  </div>

                  <div>
                    <Link
                      href={`/scenario/${s.id}`}
                      className="font-serif text-[21px] font-medium text-ink hover:text-pine transition-colors leading-snug block"
                    >
                      {s.name}
                    </Link>
                    {s.description && (
                      <p className="text-[12px] text-ink-soft mt-1 line-clamp-2">{s.description}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-3 border-t border-rule font-mono tabular-nums">
                    <div>
                      <div className="text-[9px] uppercase text-ink-muted">Est / Mo</div>
                      <div className="text-[13px] font-semibold text-ink">
                        {formatInr(s.monthlyBestCost)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-ink-muted">Peak</div>
                      <div className="text-[13px] text-ink">{formatNumber(s.peakRps)} r/s</div>
                    </div>
                    <div>
                      <div className="text-[9px] uppercase text-ink-muted">Users</div>
                      <div className="text-[13px] text-ink">{formatNumber(s.users)}</div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-rule text-[11px] font-mono">
                  <span className="text-ink-muted truncate">{formatRelativeDate(s.createdAt)}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(s.id)}
                      className="p-1.5 border border-rule bg-paper hover:border-ink rounded-[2px] text-ink-soft hover:text-ink cursor-pointer"
                      title="Copy shareable link"
                    >
                      {copiedId === s.id ? (
                        <Check className="w-3.5 h-3.5 text-pine" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <Link
                      href={`/scenario/${s.id}`}
                      className="p-1.5 border border-rule bg-paper hover:border-pine hover:text-pine rounded-[2px] text-ink-soft"
                      title="Open scenario"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      disabled={deletingId === s.id}
                      onClick={() => handleDelete(s.id, s.name)}
                      className="p-1.5 border border-rule bg-paper hover:border-vermilion hover:text-vermilion rounded-[2px] text-ink-soft cursor-pointer disabled:opacity-40"
                      title="Delete scenario"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
