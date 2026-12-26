"use client";

import { Play, Loader2 } from "lucide-react";
import { useState } from "react";
import { WORKLOAD_TEMPLATES } from "@/lib/templates";

const SAMPLE_PAYLOAD = JSON.stringify(
  {
    users: 800,
    trafficCurve: WORKLOAD_TEMPLATES[0].input.trafficCurve,
    storageGb: 1200,
    transferOutGb: 850,
    needsOsControl: true,
    dataMustStayOnCampus: true,
    communityMode: false,
    preferredVmSize: "auto",
  },
  null,
  2
);

const ENDPOINTS = [
  {
    method: "GET",
    path: "/health",
    summary: "Mandatory evaluator health probe returning roll_no, problem number, and deployed git commit SHA.",
  },
  {
    method: "POST",
    path: "/api/estimate",
    summary: "Stateless estimator accepting a workload JSON payload and returning recommendation, cost breakdown, elasticity simulation, mixed plan, and 36-month break-even data.",
  },
  {
    method: "GET",
    path: "/api/scenarios",
    summary: "Lists saved scenarios stored in Neon Serverless Postgres ordered by most recent.",
  },
  {
    method: "POST",
    path: "/api/scenarios",
    summary: "Validates inputs with Zod, recalculates server-side, stores the snapshot in Postgres, and returns its shareable /scenario/{id} URL.",
  },
  {
    method: "GET",
    path: "/api/scenarios/{id}",
    summary: "Retrieves a single persisted scenario record (404 JSON if absent).",
  },
  {
    method: "DELETE",
    path: "/api/scenarios/{id}",
    summary: "Deletes a saved scenario from Postgres.",
  },
  {
    method: "GET",
    path: "/api/scenarios/compare?a={id1}&b={id2}",
    summary: "Returns both persisted scenarios plus computed delta metrics.",
  },
];

export default function ApiDocsPage() {
  const [payload, setPayload] = useState(SAMPLE_PAYLOAD);
  const [responseText, setResponseText] = useState<string>("");
  const [statusCode, setStatusCode] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const runEstimate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      setStatusCode(res.status);
      const data = await res.json();
      setResponseText(JSON.stringify(data, null, 2));
    } catch (err) {
      setStatusCode(0);
      setResponseText(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="border-b border-rule pb-5 space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-pine font-medium">
          REST Contract · Stateless Serverless Functions
        </div>
        <h1 className="font-serif text-[34px] sm:text-[40px] font-medium tracking-tight text-ink leading-none">
          API Reference &amp; Live Explorer
        </h1>
        <p className="text-[14px] text-ink-soft">
          All endpoints run on Vercel Serverless Functions with Zod input validation and clear HTTP error responses.
        </p>
      </div>

      {/* Endpoints Table */}
      <section className="bg-sheet border border-rule rounded-[2px] overflow-hidden">
        <table className="w-full text-[13px] border-collapse">
          <thead>
            <tr className="bg-ledger border-b border-rule-strong font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted text-left">
              <th className="py-2.5 px-4 w-24">Method</th>
              <th className="py-2.5 px-4">Endpoint</th>
              <th className="py-2.5 px-4">Description</th>
            </tr>
          </thead>
          <tbody>
            {ENDPOINTS.map((ep) => (
              <tr key={`${ep.method}-${ep.path}`} className="border-b border-rule last:border-b-0">
                <td className="py-2.5 px-4">
                  <span
                    className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-[1px] ${
                      ep.method === "GET"
                        ? "bg-pine-wash text-pine"
                        : ep.method === "POST"
                        ? "bg-ochre-wash text-ochre"
                        : "bg-vermilion-wash text-vermilion"
                    }`}
                  >
                    {ep.method}
                  </span>
                </td>
                <td className="py-2.5 px-4 font-mono text-[12px] text-ink whitespace-nowrap">
                  {ep.path}
                </td>
                <td className="py-2.5 px-4 text-ink-soft">{ep.summary}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* Interactive Live Runner */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif text-[24px] font-medium text-ink">
            Try <code className="font-mono text-[20px] text-pine">POST /api/estimate</code> Live
          </h2>
          <button
            type="button"
            onClick={runEstimate}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[12px] font-medium bg-pine text-paper hover:bg-pine-dark rounded-[2px] cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            Send Request
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted block">
              Request JSON Body
            </label>
            <textarea
              rows={18}
              value={payload}
              onChange={(e) => setPayload(e.target.value)}
              className="w-full bg-sheet border border-rule-strong rounded-[2px] p-3 font-mono text-[12px] text-ink focus:outline-none focus:border-pine"
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                Response JSON
              </label>
              {statusCode !== null && (
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.5 rounded-[1px] ${
                    statusCode >= 200 && statusCode < 300
                      ? "bg-pine-wash text-pine"
                      : "bg-vermilion-wash text-vermilion"
                  }`}
                >
                  HTTP {statusCode}
                </span>
              )}
            </div>
            <pre className="w-full h-[358px] overflow-auto bg-[#14171A] text-[#EAE6DD] border border-ink rounded-[2px] p-3 font-mono text-[11px] leading-relaxed">
              {responseText || "// Click 'Send Request' to execute POST /api/estimate"}
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
