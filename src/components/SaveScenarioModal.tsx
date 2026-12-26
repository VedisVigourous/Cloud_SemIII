"use client";

import { Check, Copy, ExternalLink, Loader2, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import type { WorkloadInput } from "@/lib/types";

interface SaveScenarioModalProps {
  open: boolean;
  onClose: () => void;
  inputs: WorkloadInput;
}

export function SaveScenarioModal({ open, onClose, inputs }: SaveScenarioModalProps) {
  const [name, setName] = useState(inputs.name || "Untitled Workload");
  const [description, setDescription] = useState(inputs.description || "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedUrl, setSavedUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleResetAndClose = () => {
    setError(null);
    setSavedUrl(null);
    setCopied(false);
    onClose();
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const res = await fetch("/api/scenarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...inputs,
          name: name.trim(),
          description: description.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to save scenario.");
        return;
      }
      const sharePath: string = data.shareUrl;
      setSavedUrl(sharePath);
      toast.success("Scenario saved to cloud database");
    } catch {
      setError("Network error while saving scenario.");
    } finally {
      setSaving(false);
    }
  };

  const copyShareUrl = async () => {
    if (!savedUrl) return;
    const full = `${window.location.origin}${savedUrl}`;
    await navigator.clipboard.writeText(full);
    setCopied(true);
    toast.success("Shareable link copied");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Save scenario"
    >
      <div className="bg-sheet border border-ink w-full max-w-md rounded-[2px] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 bg-ledger border-b border-rule">
          <h3 className="font-serif text-[20px] font-medium text-ink">
            {savedUrl ? "Scenario Saved" : "Save & Share Scenario"}
          </h3>
          <button
            type="button"
            onClick={handleResetAndClose}
            className="p-1 text-ink-soft hover:text-ink cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {savedUrl ? (
          <div className="p-5 space-y-4">
            <p className="text-[13px] text-ink-soft">
              Persisted to <strong className="text-ink">Neon Serverless Postgres</strong>. Anyone with this
              permanent URL can inspect the recommendation, charts, and PDF report:
            </p>
            <div className="flex items-center gap-2 bg-paper border border-rule-strong p-2 rounded-[2px]">
              <code className="font-mono text-[12px] text-ink truncate flex-1">{savedUrl}</code>
              <button
                type="button"
                onClick={copyShareUrl}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono bg-pine text-paper rounded-[2px] hover:bg-pine-dark cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-3 py-1.5 text-[12px] text-ink-soft hover:text-ink cursor-pointer"
              >
                Keep Editing
              </button>
              <Link
                href={savedUrl}
                onClick={handleResetAndClose}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-[12px] font-medium bg-ink text-paper rounded-[2px] hover:bg-pine transition-colors"
              >
                Open Shareable Page <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="p-5 space-y-4">
            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                Scenario Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. ABES Exam Portal v2"
                className="w-full bg-paper border border-rule-strong rounded-[2px] px-3 py-2 text-[14px] text-ink focus:outline-none focus:border-pine"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                Notes (optional)
              </label>
              <textarea
                rows={2}
                maxLength={280}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Context for comparing this run against another architecture..."
                className="w-full bg-paper border border-rule-strong rounded-[2px] px-3 py-2 text-[13px] text-ink focus:outline-none focus:border-pine"
              />
            </div>

            {error && (
              <div className="bg-vermilion-wash border border-vermilion/30 text-vermilion text-[12px] px-3 py-2 rounded-[2px]">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleResetAndClose}
                className="px-3 py-1.5 text-[12px] text-ink-soft hover:text-ink cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-[12px] font-medium bg-pine text-paper rounded-[2px] hover:bg-pine-dark transition-colors disabled:opacity-60 cursor-pointer"
              >
                {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {saving ? "Saving..." : "Save to Cloud DB"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
