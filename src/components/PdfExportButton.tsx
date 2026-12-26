"use client";

import { FileDown } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { PROJECT_META } from "@/config/cloudwise";
import { slugify } from "@/lib/format";
import type { EstimateResult } from "@/lib/types";

interface PdfExportButtonProps {
  result: EstimateResult;
  title?: string;
  className?: string;
}

function pdfRs(amount: number): string {
  return `Rs. ${Math.round(amount).toLocaleString("en-IN")}`;
}

export function PdfExportButton({ result, title, className }: PdfExportButtonProps) {
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const { default: jsPDF } = await import("jspdf");
      const { default: autoTable } = await import("jspdf-autotable");

      const doc = new jsPDF({ unit: "pt", format: "a4" });
      const reportTitle = title || result.inputs.name || "CloudWise Scenario Report";

      // Header band
      doc.setFillColor(14, 77, 58); // Deep Pine #0E4D3A
      doc.rect(0, 0, 595.28, 76, "F");

      doc.setTextColor(246, 244, 239);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(20);
      doc.text("CloudWise", 40, 36);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text("ABES Cloud Service-Model & Cost Report (Simulated)", 40, 54);
      doc.text(
        `${PROJECT_META.studentName}  |  Roll ${PROJECT_META.rollNo}  |  ${PROJECT_META.section}`,
        555,
        36,
        { align: "right" }
      );
      doc.text(
        `Generated ${new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}`,
        555,
        54,
        { align: "right" }
      );

      // Scenario Title
      doc.setTextColor(20, 23, 26);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text(reportTitle, 40, 108);

      // Recommendation Box
      doc.setFillColor(230, 240, 236);
      doc.setDrawColor(14, 77, 58);
      doc.roundedRect(40, 122, 515, 76, 2, 2, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(10);
      doc.setTextColor(14, 77, 58);
      doc.text("RECOMMENDED ARCHITECTURE", 54, 140);

      doc.setTextColor(20, 23, 26);
      doc.setFontSize(14);
      doc.text(
        `${result.recommendation.deploymentModel} ${result.recommendation.serviceModel} — ${result.recommendation.recommendedPlanLabel}`,
        54,
        158
      );

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9.2);
      const wrappedReason = doc.splitTextToSize(result.recommendation.headlineReason, 488);
      doc.text(wrappedReason, 54, 174);

      // Workload & Elasticity Summary Table
      autoTable(doc, {
        startY: 214,
        theme: "grid",
        headStyles: { fillColor: [20, 23, 26], textColor: [246, 244, 239], fontSize: 8.5 },
        styles: { fontSize: 8.5, cellPadding: 5, textColor: [20, 23, 26] },
        head: [["Workload Metric", "Value", "Elasticity Metric", "Value"]],
        body: [
          [
            "Users",
            result.inputs.users.toLocaleString("en-IN"),
            "Target Utilisation",
            `${Math.round(result.config.targetUtilisation * 100)}% (min ${result.config.minInstances} inst.)`,
          ],
          [
            "Peak / Avg Traffic",
            `${result.trafficSummary.peakRps} / ${result.trafficSummary.avgRps.toFixed(1)} req/s`,
            "Scale-Up Delay",
            `${result.config.scaleUpDelayHours} hour`,
          ],
          [
            "Storage / Egress",
            `${result.inputs.storageGb} GB / ${result.inputs.transferOutGb} GB`,
            "Over-Provision Waste",
            `${result.elasticity.overProvisioningWastePct.toFixed(1)}%`,
          ],
          [
            "OS Control Needed",
            result.inputs.needsOsControl ? "Yes" : "No",
            "Saved by Scaling",
            `${pdfRs(result.elasticity.moneySavedByScaling)} / mo`,
          ],
          [
            "Data On Campus",
            result.inputs.dataMustStayOnCampus ? "Yes" : "No",
            "SLA Breach Hours",
            `${result.elasticity.slaBreachHours} hr(s) ${
              result.elasticity.breachHourIndices.length
                ? `(${result.elasticity.breachHourIndices.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")})`
                : ""
            }`,
          ],
        ],
      });

      const afterSummaryY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

      // Monthly Cost Comparison Table
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.setTextColor(20, 23, 26);
      doc.text("30-Day Monthly Cost Comparison (ABES Cloud Rate Card)", 40, afterSummaryY);

      autoTable(doc, {
        startY: afterSummaryY + 8,
        theme: "striped",
        headStyles: { fillColor: [14, 77, 58], textColor: [255, 255, 255], fontSize: 8.5 },
        styles: { fontSize: 8.5, cellPadding: 5 },
        columnStyles: {
          1: { halign: "right" },
          2: { halign: "right" },
          3: { halign: "right" },
          4: { halign: "right", fontStyle: "bold" },
        },
        head: [["Option", "Compute", "Storage", "Transfer", "Monthly Total"]],
        body: result.costComparison.map((opt) => [
          `${opt.label}${opt.isRecommended ? " [REC]" : ""}`,
          pdfRs(opt.compute),
          pdfRs(opt.storage),
          pdfRs(opt.transfer),
          pdfRs(opt.total),
        ]),
      });

      const afterCostY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

      // Bonus insights table (Mixed Plan + Break-Even)
      doc.setFont("helvetica", "bold");
      doc.setFontSize(11);
      doc.text("Bonus Optimisations: Mixed Plan & 36-Month Break-Even", 40, afterCostY);

      autoTable(doc, {
        startY: afterCostY + 8,
        theme: "grid",
        headStyles: { fillColor: [78, 85, 93], textColor: [255, 255, 255], fontSize: 8.5 },
        styles: { fontSize: 8.5, cellPadding: 5 },
        head: [["Analysis", "Result"]],
        body: [
          [
            "Optimal Mixed Plan",
            `${result.mixedPlan.vmLabel}: ${result.mixedPlan.reservedInstances} reserved + up to ${result.mixedPlan.maxBurstInstances} burst = ${pdfRs(result.mixedPlan.totalMonthly)}/mo`,
          ],
          [
            "Mixed Savings vs On-Demand",
            `${pdfRs(result.mixedPlan.savingsVsOnDemand)}/mo (${result.mixedPlan.savingsPctVsOnDemand.toFixed(1)}%)`,
          ],
          [
            "On-Premise Servers Needed",
            `${result.breakEven.onPremServersNeeded} server(s) (${pdfRs(result.breakEven.onPremCapexTotal)} upfront CapEx)`,
          ],
          [
            "Break-Even vs On-Demand IaaS",
            result.breakEven.crossoverVsOnDemand
              ? `Month ${result.breakEven.crossoverVsOnDemand} (exact: ${result.breakEven.exactMonthsVsOnDemand?.toFixed(1)} mo)`
              : "Never within 36 months (cloud stays cheaper)",
          ],
          [
            "Break-Even vs Mixed Plan",
            result.breakEven.crossoverVsMixed
              ? `Month ${result.breakEven.crossoverVsMixed} (exact: ${result.breakEven.exactMonthsVsMixed?.toFixed(1)} mo)`
              : "Never within 36 months",
          ],
        ],
      });

      const afterBonusY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 18;

      // 24-hour curve footer row
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.text("24-Hour Traffic Profile (req/s, hour 00 to 23)", 40, afterBonusY);
      doc.setFont("courier", "normal");
      doc.setFontSize(8);
      doc.setTextColor(78, 85, 93);
      doc.text(
        result.inputs.trafficCurve
          .slice(0, 12)
          .map((v, i) => `${String(i).padStart(2, "0")}:${v}`)
          .join("  "),
        40,
        afterBonusY + 14
      );
      doc.text(
        result.inputs.trafficCurve
          .slice(12, 24)
          .map((v, i) => `${String(i + 12).padStart(2, "0")}:${v}`)
          .join("  "),
        40,
        afterBonusY + 26
      );

      // Disclaimer footer
      doc.setFont("helvetica", "italic");
      doc.setFontSize(8);
      doc.setTextColor(118, 125, 133);
      doc.text(
        "Generated by CloudWise (Problem 2, 25VA302). All figures use the simulated ABES Cloud rate card.",
        40,
        808
      );

      doc.save(`CloudWise-${slugify(reportTitle)}.pdf`);
      toast.success("Scenario PDF exported");
    } catch (err) {
      console.error(err);
      toast.error("Could not generate PDF report.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleExport}
      disabled={exporting}
      className={
        className ??
        "inline-flex items-center gap-1.5 px-3 py-1.5 text-[12px] font-medium border border-rule-strong bg-sheet text-ink hover:border-ink hover:bg-ledger rounded-[2px] transition-colors disabled:opacity-60 cursor-pointer"
      }
    >
      <FileDown className="w-3.5 h-3.5" />
      {exporting ? "Generating..." : "Export PDF"}
    </button>
  );
}
