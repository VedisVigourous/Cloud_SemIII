import { ABES_RATE_CARD } from "@/config/cloudwise";
import type {
  CostBreakdownOption,
  CostOptionKey,
  DeploymentModel,
  MixedPlanResult,
  RecommendationResult,
  RuleDefinition,
  RuleEvaluationTrace,
  ServiceModel,
  WorkloadInput,
} from "./types";

/**
 * Single source of truth for CloudWise's transparent rule engine.
 * Rendered verbatim on /how-we-decide and executed on every estimate.
 */
export const DECISION_RULES: RuleDefinition[] = [
  // Deployment rules (evaluated top-to-bottom; first match wins)
  {
    id: "DEP-01",
    kind: "deployment",
    priority: 1,
    title: "Hybrid Cloud Bursting",
    conditionText:
      "Data must stay on campus AND (peak-to-average ratio ≥ 2.0 OR egress ≥ 500 GB OR peak ≥ 200 req/s)",
    outcome: "Hybrid",
    rationale:
      "Sensitive records remain on campus servers while bursty traffic or high outbound delivery scales elastically on public cloud.",
  },
  {
    id: "DEP-02",
    kind: "deployment",
    priority: 2,
    title: "Strict On-Campus Residency",
    conditionText: "Data must stay on campus (steady / moderate workload)",
    outcome: "Private",
    rationale:
      "Dedicated private infrastructure keeps all compute and data inside campus boundaries for compliance and predictable steady load.",
  },
  {
    id: "DEP-03",
    kind: "deployment",
    priority: 3,
    title: "Shared Institutional Consortium",
    conditionText: "Shared community workload toggle is enabled",
    outcome: "Community",
    rationale:
      "Pooling infrastructure across collaborating colleges/departments cuts cost while enforcing uniform governance policies.",
  },
  {
    id: "DEP-04",
    kind: "deployment",
    priority: 4,
    title: "Default Cloud Elasticity",
    conditionText: "No campus residency or consortium constraint",
    outcome: "Public",
    rationale:
      "Pay-as-you-go public cloud eliminates upfront CapEx, accelerates launch time, and scales to absorb demand spikes.",
  },

  // Service-model rules (evaluated top-to-bottom; first match wins)
  {
    id: "SVC-01",
    kind: "service",
    priority: 1,
    title: "OS / Kernel Control Requirement",
    conditionText: "OS-level control is required",
    outcome: "IaaS",
    rationale:
      "Only IaaS exposes root/kernel configuration, custom OS packages, and network tuning. We then pick On-Demand, Reserved, or Mixed based on cost.",
  },
  {
    id: "SVC-02",
    kind: "service",
    priority: 2,
    title: "Turnkey SaaS Economics",
    conditionText:
      "No OS control AND users ≤ 250 AND peak/avg ≤ 3.0 AND SaaS cost ≤ 1.15 × cheapest infra option",
    outcome: "SaaS",
    rationale:
      "At smaller team sizes, avoiding maintenance and DevOps overhead beats shaving a small fraction off raw cloud compute.",
  },
  {
    id: "SVC-03",
    kind: "service",
    priority: 3,
    title: "Managed PaaS Sweet Spot",
    conditionText: "No OS control AND PaaS cost ≤ 1.10 × cheapest IaaS On-Demand cost",
    outcome: "PaaS",
    rationale:
      "When OS access is unnecessary and managed PaaS stays within 10% of raw IaaS, automated deployments and scaling outweigh raw VM savings.",
  },
  {
    id: "SVC-04",
    kind: "service",
    priority: 4,
    title: "Scale-Driven IaaS Dominance",
    conditionText: "Fallback when IaaS beats PaaS by more than 10%",
    outcome: "IaaS",
    rationale:
      "At higher sustained traffic or aggressive base-load discounts, IaaS (especially Mixed Reserved + On-Demand) delivers the lowest total cost.",
  },
];

function fmtInr(value: number): string {
  return `₹${Math.round(value).toLocaleString("en-IN")}`;
}

export function buildRecommendation(params: {
  input: WorkloadInput;
  peakRps: number;
  peakToAvgRatio: number;
  options: Record<CostOptionKey, CostBreakdownOption>;
  mixedPlan: MixedPlanResult;
}): RecommendationResult {
  const { input, peakRps, peakToAvgRatio, options, mixedPlan } = params;

  const isSpiky =
    peakToAvgRatio >= 2.0 || input.transferOutGb >= 500 || peakRps >= 200;

  // Deployment model evaluation
  const depChecks: Record<string, { matched: boolean; evidence: string }> = {
    "DEP-01": {
      matched: input.dataMustStayOnCampus && isSpiky,
      evidence: `onCampus=${input.dataMustStayOnCampus}, peak/avg=${peakToAvgRatio.toFixed(2)}, egress=${input.transferOutGb} GB, peak=${peakRps} req/s`,
    },
    "DEP-02": {
      matched: input.dataMustStayOnCampus,
      evidence: `onCampus=${input.dataMustStayOnCampus}, spiky=${isSpiky}`,
    },
    "DEP-03": {
      matched: input.communityMode,
      evidence: `communityMode=${input.communityMode}`,
    },
    "DEP-04": {
      matched: true,
      evidence: "Fallback default when no residency or consortium constraint applies",
    },
  };

  let deploymentSelectedId = "DEP-04";
  for (const id of ["DEP-01", "DEP-02", "DEP-03", "DEP-04"]) {
    if (depChecks[id].matched) {
      deploymentSelectedId = id;
      break;
    }
  }

  const deploymentTrace: RuleEvaluationTrace[] = DECISION_RULES.filter(
    (r) => r.kind === "deployment"
  ).map((rule) => ({
    ...rule,
    matched: depChecks[rule.id].matched,
    selected: rule.id === deploymentSelectedId,
    evidence: depChecks[rule.id].evidence,
  }));

  const selectedDepRule = deploymentTrace.find((r) => r.selected)!;
  const deploymentModel = selectedDepRule.outcome as DeploymentModel;

  // Service model evaluation
  const iaasOdTotal = options["iaas-on-demand"].total;
  const iaasResTotal = options["iaas-reserved"].total;
  const iaasMixedTotal = options["iaas-mixed"].total;
  const paasTotal = options.paas.total;
  const saasTotal = options.saas.total;
  const cheapestInfra = Math.min(iaasOdTotal, iaasResTotal, iaasMixedTotal, paasTotal);

  const svcChecks: Record<string, { matched: boolean; evidence: string }> = {
    "SVC-01": {
      matched: input.needsOsControl,
      evidence: `needsOsControl=${input.needsOsControl}`,
    },
    "SVC-02": {
      matched:
        !input.needsOsControl &&
        input.users <= 250 &&
        peakToAvgRatio <= 3.0 &&
        saasTotal <= cheapestInfra * 1.15,
      evidence: `users=${input.users}, peak/avg=${peakToAvgRatio.toFixed(2)}, SaaS ${fmtInr(
        saasTotal
      )} vs 1.15×cheapest (${fmtInr(cheapestInfra * 1.15)})`,
    },
    "SVC-03": {
      matched: !input.needsOsControl && paasTotal <= iaasOdTotal * 1.10,
      evidence: `PaaS ${fmtInr(paasTotal)} vs 1.10×IaaS-OD (${fmtInr(iaasOdTotal * 1.10)})`,
    },
    "SVC-04": {
      matched: true,
      evidence: `IaaS Mixed ${fmtInr(iaasMixedTotal)} vs PaaS ${fmtInr(paasTotal)}`,
    },
  };

  let serviceSelectedId = "SVC-04";
  for (const id of ["SVC-01", "SVC-02", "SVC-03", "SVC-04"]) {
    if (svcChecks[id].matched) {
      serviceSelectedId = id;
      break;
    }
  }

  const serviceTrace: RuleEvaluationTrace[] = DECISION_RULES.filter(
    (r) => r.kind === "service"
  ).map((rule) => ({
    ...rule,
    matched: svcChecks[rule.id].matched,
    selected: rule.id === serviceSelectedId,
    evidence: svcChecks[rule.id].evidence,
  }));

  const selectedSvcRule = serviceTrace.find((r) => r.selected)!;
  const serviceModel = selectedSvcRule.outcome as ServiceModel;

  // Choose concrete plan option inside the chosen service model
  let recommendedOptionKey: CostOptionKey;
  let recommendedPlanLabel: string;

  if (serviceModel === "SaaS") {
    recommendedOptionKey = "saas";
    recommendedPlanLabel = `SaaS Per-Seat (${input.users} users)`;
  } else if (serviceModel === "PaaS") {
    recommendedOptionKey = "paas";
    recommendedPlanLabel = "PaaS Auto-Scale";
  } else {
    // Inside IaaS, pick the cheapest between On-Demand, Reserved, and Mixed Plan
    if (iaasMixedTotal < iaasOdTotal && iaasMixedTotal <= iaasResTotal) {
      recommendedOptionKey = "iaas-mixed";
      recommendedPlanLabel = `Mixed IaaS (${mixedPlan.reservedInstances} Res. + ${mixedPlan.maxBurstInstances} Burst ${ABES_RATE_CARD.iaas[mixedPlan.vmSize].shortLabel})`;
    } else if (iaasResTotal < iaasOdTotal) {
      recommendedOptionKey = "iaas-reserved";
      recommendedPlanLabel = `Reserved ${ABES_RATE_CARD.iaas[options["iaas-reserved"].vmSize ?? "small"].shortLabel}`;
    } else {
      recommendedOptionKey = "iaas-on-demand";
      recommendedPlanLabel = `On-Demand ${ABES_RATE_CARD.iaas[options["iaas-on-demand"].vmSize ?? "small"].shortLabel}`;
    }
  }

  const monthlyEstimate = options[recommendedOptionKey].total;

  // Build crisp input-grounded rationale
  const depPhrase =
    deploymentModel === "Hybrid"
      ? `data residency is required on campus while ${peakToAvgRatio.toFixed(1)}× peak-to-average swings (${peakRps} req/s peak, ${input.transferOutGb} GB egress) benefit from cloud bursting`
      : deploymentModel === "Private"
      ? `data must remain on campus and traffic stays relatively steady (${peakToAvgRatio.toFixed(1)}× ratio)`
      : deploymentModel === "Community"
      ? `the workload is flagged for shared multi-college institutional governance`
      : `no campus residency restriction applies, letting you stay pay-as-you-go with zero CapEx`;

  const svcPhrase =
    serviceModel === "IaaS" && input.needsOsControl
      ? `OS-level control is required, ruling out PaaS and SaaS — ${recommendedPlanLabel} delivers the lowest IaaS bill at ${fmtInr(monthlyEstimate)}/month`
      : serviceModel === "SaaS"
      ? `with ${input.users} users and no OS control needed, turnkey SaaS (${fmtInr(monthlyEstimate)}/month) stays within 15% of raw infrastructure while eliminating ops effort`
      : serviceModel === "PaaS"
      ? `no OS control is needed and PaaS (${fmtInr(monthlyEstimate)}/month) stays within 10% of On-Demand IaaS (${fmtInr(iaasOdTotal)}/month), giving you managed auto-scaling`
      : `IaaS ${recommendedPlanLabel} (${fmtInr(monthlyEstimate)}/month) beats PaaS (${fmtInr(paasTotal)}/month) by more than 10% at your traffic profile`;

  const headlineReason = `Choose ${deploymentModel} ${serviceModel} because ${depPhrase}; meanwhile, ${svcPhrase}.`;

  const cheapestOverall = Object.values(options).reduce((b, c) =>
    c.total < b.total ? c : b
  );
  const diffFromCheapest = monthlyEstimate - cheapestOverall.total;
  const tradeoffNote =
    diffFromCheapest <= 1
      ? `${recommendedPlanLabel} is also the lowest-cost option overall on the ABES Cloud rate card.`
      : `Note: ${cheapestOverall.label} is ${fmtInr(diffFromCheapest)}/mo cheaper (${fmtInr(
          cheapestOverall.total
        )}/mo), but trades away ${
          serviceModel === "SaaS"
            ? "zero-ops turnkey management"
            : serviceModel === "PaaS"
            ? "managed scaling & deployment simplicity"
            : "your OS-level control requirement"
        }.`;

  return {
    serviceModel,
    deploymentModel,
    recommendedOptionKey,
    recommendedPlanLabel,
    monthlyEstimate,
    headlineReason,
    tradeoffNote,
    triggeredRuleIds: [deploymentSelectedId, serviceSelectedId],
    deploymentTrace,
    serviceTrace,
  };
}
