import {
  ABES_RATE_CARD,
  BREAK_EVEN_HORIZON_MONTHS,
  IAAS_SIZES,
  SYSTEM_PARAMETERS,
  type IaaSVmSizeKey,
} from "@/config/cloudwise";
import { buildRecommendation } from "./recommend";
import type {
  BreakEvenPoint,
  BreakEvenResult,
  CostBreakdownOption,
  ElasticitySimulation,
  EstimateConfigSnapshot,
  EstimateResult,
  HourlyElasticityPoint,
  MixedPlanPoint,
  MixedPlanResult,
  WorkloadInput,
} from "./types";

/**
 * Guarded floating-point ceiling division.
 * Avoids IEEE-754 drift such as 140 / (200 * 0.7) rounding up to 2.
 */
export function computeInstancesNeeded(
  rps: number,
  capacityRps: number,
  targetUtilisation: number = SYSTEM_PARAMETERS.TARGET_UTILISATION,
  minInstances: number = SYSTEM_PARAMETERS.MIN_INSTANCES
): number {
  const effectiveCapacity = Number((capacityRps * targetUtilisation).toFixed(6));
  if (effectiveCapacity <= 0) return minInstances;
  if (rps <= 0) return minInstances;
  const raw = Math.ceil((rps - 1e-9) / effectiveCapacity);
  return Math.max(minInstances, raw);
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/**
 * Simulates 24-hour elastic scaling with:
 *   - Target utilisation (default 70%)
 *   - Minimum instances (default 1)
 *   - Scale-up delay (default 1 hour): newly launched instances only serve from h + delay
 *   - Instant scale-down when demand drops below active capacity
 */
export function simulateElasticity(
  trafficCurve: number[],
  options: {
    unitLabel: string;
    capacityRps: number;
    hourlyRate: number;
    targetUtilisation?: number;
    minInstances?: number;
    scaleUpDelayHours?: number;
    daysPerMonth?: number;
  }
): ElasticitySimulation {
  const targetUtilisation = options.targetUtilisation ?? SYSTEM_PARAMETERS.TARGET_UTILISATION;
  const minInstances = options.minInstances ?? SYSTEM_PARAMETERS.MIN_INSTANCES;
  const delay = Math.max(0, Math.floor(options.scaleUpDelayHours ?? SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS));
  const daysPerMonth = options.daysPerMonth ?? SYSTEM_PARAMETERS.DAYS_PER_MONTH;

  const effectiveCapacityRps = Number((options.capacityRps * targetUtilisation).toFixed(6));
  const desired = trafficCurve.map((rps) =>
    computeInstancesNeeded(rps, options.capacityRps, targetUtilisation, minInstances)
  );
  const fixedPeakInstances = Math.max(...desired, minInstances);

  const pending = new Array<number>(trafficCurve.length + delay + 2).fill(0);
  let active = desired[0] ?? minInstances;

  const hourly: HourlyElasticityPoint[] = [];
  const breachHourIndices: number[] = [];

  for (let h = 0; h < trafficCurve.length; h++) {
    active += pending[h];
    pending[h] = 0;

    let inFlight = 0;
    for (let t = h + 1; t < pending.length; t++) {
      inFlight += pending[t];
    }

    const rps = trafficCurve[h];
    const needed = desired[h];
    let launchingNow = 0;

    if (active >= needed) {
      // Scale down excess immediately and drop obsolete queued boots.
      active = needed;
      for (let t = h + 1; t < pending.length; t++) {
        pending[t] = 0;
      }
    } else {
      const deficitToLaunch = needed - active - inFlight;
      if (deficitToLaunch > 0) {
        if (delay === 0) {
          active += deficitToLaunch;
        } else {
          pending[h + delay] += deficitToLaunch;
          launchingNow = deficitToLaunch;
        }
      }
    }

    const isSlaBreach = active < needed;
    if (isSlaBreach) breachHourIndices.push(h);

    const servingEffectiveCapacity = active * effectiveCapacityRps;
    const shortfallRps = isSlaBreach ? roundMoney(Math.max(0, rps - servingEffectiveCapacity)) : 0;
    const utilisationPct =
      rps <= 0 ? 0 : roundMoney((rps / (active * options.capacityRps)) * 100);

    hourly.push({
      hour: h,
      label: formatHourLabel(h),
      rps: roundMoney(rps),
      needed,
      serving: active,
      fixedPeak: fixedPeakInstances,
      effectiveCapacityRps: roundMoney(servingEffectiveCapacity),
      rawCapacityRps: roundMoney(active * options.capacityRps),
      utilisationPct,
      isSlaBreach,
      shortfallRps,
      launchingNow,
    });
  }

  const dailyInstanceHoursElastic = desired.reduce((acc, n) => acc + n, 0);
  const dailyInstanceHoursFixed = fixedPeakInstances * trafficCurve.length;
  const overProvisioningWastePct =
    dailyInstanceHoursFixed === 0
      ? 0
      : roundMoney(((dailyInstanceHoursFixed - dailyInstanceHoursElastic) / dailyInstanceHoursFixed) * 100);

  const monthlyComputeElastic = roundMoney(dailyInstanceHoursElastic * daysPerMonth * options.hourlyRate);
  const monthlyComputeFixed = roundMoney(dailyInstanceHoursFixed * daysPerMonth * options.hourlyRate);
  const moneySavedByScaling = roundMoney(monthlyComputeFixed - monthlyComputeElastic);

  const peakRps = Math.max(...trafficCurve, 0);
  const avgRps = trafficCurve.reduce((acc, v) => acc + v, 0) / Math.max(trafficCurve.length, 1);
  const peakToAvgRatio = avgRps > 0 ? roundMoney(peakRps / avgRps) : 1;

  return {
    unitLabel: options.unitLabel,
    capacityRps: options.capacityRps,
    effectiveCapacityRps,
    hourlyRate: options.hourlyRate,
    hourly,
    minInstancesUsed: Math.min(...desired),
    fixedPeakInstances,
    dailyInstanceHoursElastic,
    dailyInstanceHoursFixed,
    overProvisioningWastePct,
    monthlyComputeElastic,
    monthlyComputeFixed,
    moneySavedByScaling,
    slaBreachHours: breachHourIndices.length,
    breachHourIndices,
    peakRps: roundMoney(peakRps),
    avgRps: roundMoney(avgRps),
    peakToAvgRatio,
  };
}

/**
 * Exhaustively sweeps every integer reserved base count r ∈ [0..peak]
 * across Small, Medium, and Large IaaS VMs to find the cheapest mixed plan:
 *   Reserved base (40% off × 720h) + On-Demand burst (for hours above r).
 */
export function computeMixedPlanOptimizer(
  iaasBySize: Record<
    IaaSVmSizeKey,
    { elasticity: ElasticitySimulation; onDemandTotal: number; reservedTotal: number }
  >,
  storageMonthly: number,
  transferMonthly: number,
  preferredVmSize: "auto" | IaaSVmSizeKey
): MixedPlanResult {
  const discountFactor = 1 - ABES_RATE_CARD.reservedDiscount;
  const hoursPerMonth = SYSTEM_PARAMETERS.HOURS_PER_MONTH;
  const daysPerMonth = SYSTEM_PARAMETERS.DAYS_PER_MONTH;

  const evalSize = (vmSize: IaaSVmSizeKey) => {
    const spec = ABES_RATE_CARD.iaas[vmSize];
    const sim = iaasBySize[vmSize].elasticity;
    const desired = sim.hourly.map((pt) => pt.needed);
    const peak = sim.fixedPeakInstances;

    let bestCurvePoint: MixedPlanPoint | null = null;
    const rawCurve: MixedPlanPoint[] = [];

    for (let r = 0; r <= peak; r++) {
      const reservedMonthly = roundMoney(r * hoursPerMonth * spec.hourlyRate * discountFactor);
      const burstInstanceHoursDay = desired.reduce((acc, need) => acc + Math.max(0, need - r), 0);
      const burstMonthly = roundMoney(burstInstanceHoursDay * daysPerMonth * spec.hourlyRate);
      const computeMonthly = roundMoney(reservedMonthly + burstMonthly);
      const totalMonthly = roundMoney(computeMonthly + storageMonthly + transferMonthly);

      const point: MixedPlanPoint = {
        reservedInstances: r,
        reservedMonthly,
        burstMonthly,
        computeMonthly,
        totalMonthly,
        burstInstanceHoursDay,
        isOptimal: false,
      };
      rawCurve.push(point);

      if (!bestCurvePoint || point.totalMonthly < bestCurvePoint.totalMonthly) {
        bestCurvePoint = point;
      }
    }

    const optimal = bestCurvePoint!;
    const curve = rawCurve.map((pt) => ({
      ...pt,
      isOptimal: pt.reservedInstances === optimal.reservedInstances,
    }));

    return {
      vmSize,
      vmLabel: spec.label,
      peak,
      optimal,
      curve,
      onDemandTotal: iaasBySize[vmSize].onDemandTotal,
      reservedTotal: iaasBySize[vmSize].reservedTotal,
    };
  };

  const allEvaluated = IAAS_SIZES.map((s) => evalSize(s.key));
  const candidatePool =
    preferredVmSize === "auto"
      ? allEvaluated
      : allEvaluated.filter((entry) => entry.vmSize === preferredVmSize);

  const winner = candidatePool.reduce((best, curr) =>
    curr.optimal.totalMonthly < best.optimal.totalMonthly ? curr : best
  );

  const savingsVsOnDemand = roundMoney(winner.onDemandTotal - winner.optimal.totalMonthly);
  const savingsVsReserved = roundMoney(winner.reservedTotal - winner.optimal.totalMonthly);
  const savingsPctVsOnDemand =
    winner.onDemandTotal > 0 ? roundMoney((savingsVsOnDemand / winner.onDemandTotal) * 100) : 0;

  return {
    vmSize: winner.vmSize,
    vmLabel: winner.vmLabel,
    reservedInstances: winner.optimal.reservedInstances,
    maxBurstInstances: Math.max(0, winner.peak - winner.optimal.reservedInstances),
    peakInstances: winner.peak,
    reservedMonthly: winner.optimal.reservedMonthly,
    burstMonthly: winner.optimal.burstMonthly,
    computeMonthly: winner.optimal.computeMonthly,
    storageMonthly,
    transferMonthly,
    totalMonthly: winner.optimal.totalMonthly,
    savingsVsOnDemand,
    savingsVsReserved,
    savingsPctVsOnDemand,
    curve: winner.curve,
    allSizesSummary: allEvaluated.map((e) => ({
      vmSize: e.vmSize,
      vmLabel: e.vmLabel,
      reservedInstances: e.optimal.reservedInstances,
      maxBurstInstances: Math.max(0, e.peak - e.optimal.reservedInstances),
      totalMonthly: e.optimal.totalMonthly,
      onDemandTotal: e.onDemandTotal,
      reservedTotal: e.reservedTotal,
    })),
  };
}

function findCrossoverMonth(
  series: BreakEvenPoint[],
  key: keyof Omit<BreakEvenPoint, "month" | "onPremise">
): number | null {
  for (const pt of series) {
    if (pt.month >= 1 && pt.onPremise <= pt[key]) {
      return pt.month;
    }
  }
  return null;
}

function findExactCrossover(
  capex: number,
  onPremMonthlyOpex: number,
  cloudMonthlyTotal: number
): number | null {
  const monthlySavings = cloudMonthlyTotal - onPremMonthlyOpex;
  if (monthlySavings <= 0) return null;
  const exact = capex / monthlySavings;
  return exact <= 120 ? roundMoney(exact) : null;
}

export function computeBreakEven(
  peakRps: number,
  storageMonthly: number,
  transferMonthly: number,
  totals: {
    iaasOnDemand: number;
    iaasReserved: number;
    iaasMixed: number;
    paas: number;
    saas: number;
  }
): BreakEvenResult {
  const onPremServersNeeded = computeInstancesNeeded(
    peakRps,
    ABES_RATE_CARD.onPrem.capacityRps,
    SYSTEM_PARAMETERS.TARGET_UTILISATION,
    SYSTEM_PARAMETERS.MIN_INSTANCES
  );
  const onPremCapexTotal = onPremServersNeeded * ABES_RATE_CARD.onPrem.capexOneTime;
  const onPremPowerMonthly = onPremServersNeeded * ABES_RATE_CARD.onPrem.monthlyPowerUpkeep;
  const onPremMonthlyOpex = roundMoney(onPremPowerMonthly + storageMonthly + transferMonthly);
  const onPremAmortisedMonthly = roundMoney(
    onPremCapexTotal / ABES_RATE_CARD.onPrem.amortisationMonths + onPremMonthlyOpex
  );

  const series: BreakEvenPoint[] = [];
  for (let month = 0; month <= BREAK_EVEN_HORIZON_MONTHS; month++) {
    series.push({
      month,
      onPremise: roundMoney(onPremCapexTotal + month * onPremMonthlyOpex),
      iaasOnDemand: roundMoney(month * totals.iaasOnDemand),
      iaasReserved: roundMoney(month * totals.iaasReserved),
      iaasMixed: roundMoney(month * totals.iaasMixed),
      paas: roundMoney(month * totals.paas),
      saas: roundMoney(month * totals.saas),
    });
  }

  return {
    onPremServersNeeded,
    onPremCapexTotal,
    onPremMonthlyOpex,
    onPremAmortisedMonthly,
    horizonMonths: BREAK_EVEN_HORIZON_MONTHS,
    series,
    crossoverVsOnDemand: findCrossoverMonth(series, "iaasOnDemand"),
    crossoverVsReserved: findCrossoverMonth(series, "iaasReserved"),
    crossoverVsMixed: findCrossoverMonth(series, "iaasMixed"),
    crossoverVsPaas: findCrossoverMonth(series, "paas"),
    exactMonthsVsOnDemand: findExactCrossover(onPremCapexTotal, onPremMonthlyOpex, totals.iaasOnDemand),
    exactMonthsVsMixed: findExactCrossover(onPremCapexTotal, onPremMonthlyOpex, totals.iaasMixed),
    exactMonthsVsPaas: findExactCrossover(onPremCapexTotal, onPremMonthlyOpex, totals.paas),
  };
}

/**
 * Main stateless estimation pipeline called by both the client UI (instant 60fps feedback)
 * and POST /api/estimate / POST /api/scenarios (authoritative server computation).
 */
export function estimateWorkload(input: WorkloadInput): EstimateResult {
  const storageMonthly = roundMoney(input.storageGb * ABES_RATE_CARD.storagePerGbMonth);
  const transferMonthly = roundMoney(input.transferOutGb * ABES_RATE_CARD.transferOutPerGb);

  const peakRps = Math.max(...input.trafficCurve, 0);
  const minRps = Math.min(...input.trafficCurve, 0);
  const peakHour = input.trafficCurve.findIndex((v) => v === peakRps);
  const avgRps = input.trafficCurve.reduce((a, b) => a + b, 0) / input.trafficCurve.length;
  const peakToAvgRatio = avgRps > 0 ? roundMoney(peakRps / avgRps) : 1;
  const totalDailyRequests = Math.round(
    input.trafficCurve.reduce((acc, rps) => acc + rps * 3600, 0)
  );

  // Evaluate every IaaS VM size
  const iaasBySize = {} as EstimateResult["iaasBySize"];
  for (const spec of IAAS_SIZES) {
    const elasticity = simulateElasticity(input.trafficCurve, {
      unitLabel: spec.label,
      capacityRps: spec.capacityRps,
      hourlyRate: spec.hourlyRate,
    });
    const reservedCompute = roundMoney(
      elasticity.fixedPeakInstances *
        SYSTEM_PARAMETERS.HOURS_PER_MONTH *
        spec.hourlyRate *
        (1 - ABES_RATE_CARD.reservedDiscount)
    );
    iaasBySize[spec.key] = {
      elasticity,
      onDemandTotal: roundMoney(elasticity.monthlyComputeElastic + storageMonthly + transferMonthly),
      reservedTotal: roundMoney(reservedCompute + storageMonthly + transferMonthly),
    };
  }

  // Pick optimal VM size (or honor user's explicit selection)
  const selectedVmSize: IaaSVmSizeKey =
    input.preferredVmSize !== "auto"
      ? input.preferredVmSize
      : IAAS_SIZES.reduce((best, spec) =>
          iaasBySize[spec.key].onDemandTotal < iaasBySize[best].onDemandTotal ? spec.key : best,
          "small" as IaaSVmSizeKey
        );

  const selectedVmSpec = ABES_RATE_CARD.iaas[selectedVmSize];
  const selectedElasticity = iaasBySize[selectedVmSize].elasticity;
  const reservedCompute = roundMoney(
    selectedElasticity.fixedPeakInstances *
      SYSTEM_PARAMETERS.HOURS_PER_MONTH *
      selectedVmSpec.hourlyRate *
      (1 - ABES_RATE_CARD.reservedDiscount)
  );

  // Evaluate PaaS
  const paasElasticity = simulateElasticity(input.trafficCurve, {
    unitLabel: ABES_RATE_CARD.paas.label,
    capacityRps: ABES_RATE_CARD.paas.capacityRps,
    hourlyRate: ABES_RATE_CARD.paas.hourlyRate,
  });

  // Evaluate SaaS
  const saasCompute = roundMoney(input.users * ABES_RATE_CARD.saas.monthlyPerUser);
  const saasStorage = input.applyRatesToSaas ? storageMonthly : 0;
  const saasTransfer = input.applyRatesToSaas ? transferMonthly : 0;
  const saasTotal = roundMoney(saasCompute + saasStorage + saasTransfer);

  // Evaluate Mixed Plan Optimizer (Bonus)
  const mixedPlan = computeMixedPlanOptimizer(
    iaasBySize,
    storageMonthly,
    transferMonthly,
    input.preferredVmSize
  );

  // Evaluate On-Premise (amortised over 36 months)
  const onPremServersNeeded = computeInstancesNeeded(
    peakRps,
    ABES_RATE_CARD.onPrem.capacityRps,
    SYSTEM_PARAMETERS.TARGET_UTILISATION,
    SYSTEM_PARAMETERS.MIN_INSTANCES
  );
  const onPremCompute = roundMoney(
    onPremServersNeeded *
      (ABES_RATE_CARD.onPrem.capexOneTime / ABES_RATE_CARD.onPrem.amortisationMonths +
        ABES_RATE_CARD.onPrem.monthlyPowerUpkeep)
  );
  const onPremTotal = roundMoney(onPremCompute + storageMonthly + transferMonthly);

  const rawOptions: CostBreakdownOption[] = [
    {
      key: "iaas-on-demand",
      label: `On-Demand ${selectedVmSpec.shortLabel}`,
      shortLabel: "IaaS OD",
      category: "IaaS",
      subtitle: `${selectedVmSpec.specs} · ₹${selectedVmSpec.hourlyRate}/hr · ${selectedVmSpec.capacityRps} req/s`,
      compute: selectedElasticity.monthlyComputeElastic,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: roundMoney(selectedElasticity.monthlyComputeElastic + storageMonthly + transferMonthly),
      detailNote: `Elastic ${selectedElasticity.dailyInstanceHoursElastic} inst-hrs/day (peak ${selectedElasticity.fixedPeakInstances}).`,
      vmSize: selectedVmSize,
      instanceCount: selectedElasticity.fixedPeakInstances,
    },
    {
      key: "iaas-reserved",
      label: `Reserved ${selectedVmSpec.shortLabel}`,
      shortLabel: "IaaS Res.",
      category: "IaaS",
      subtitle: `40% off × 720h · ${selectedElasticity.fixedPeakInstances} inst. fixed`,
      compute: reservedCompute,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: roundMoney(reservedCompute + storageMonthly + transferMonthly),
      detailNote: `Committed ${selectedElasticity.fixedPeakInstances} × ${SYSTEM_PARAMETERS.HOURS_PER_MONTH}h at ₹${roundMoney(
        selectedVmSpec.hourlyRate * (1 - ABES_RATE_CARD.reservedDiscount)
      )}/hr.`,
      vmSize: selectedVmSize,
      instanceCount: selectedElasticity.fixedPeakInstances,
      reservedCount: selectedElasticity.fixedPeakInstances,
    },
    {
      key: "iaas-mixed",
      label: `Mixed Plan (${ABES_RATE_CARD.iaas[mixedPlan.vmSize].shortLabel})`,
      shortLabel: "Mixed*",
      category: "IaaS",
      subtitle: `${mixedPlan.reservedInstances} reserved + up to ${mixedPlan.maxBurstInstances} burst`,
      compute: mixedPlan.computeMonthly,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: mixedPlan.totalMonthly,
      detailNote: `Auto-optimised base/peak split saves ₹${mixedPlan.savingsVsOnDemand.toLocaleString("en-IN")} vs pure On-Demand.`,
      vmSize: mixedPlan.vmSize,
      reservedCount: mixedPlan.reservedInstances,
      maxBurstCount: mixedPlan.maxBurstInstances,
    },
    {
      key: "paas",
      label: "PaaS App Platform",
      shortLabel: "PaaS",
      category: "PaaS",
      subtitle: `₹${ABES_RATE_CARD.paas.hourlyRate}/hr · ${ABES_RATE_CARD.paas.capacityRps} req/s · 1-step scale`,
      compute: paasElasticity.monthlyComputeElastic,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: roundMoney(paasElasticity.monthlyComputeElastic + storageMonthly + transferMonthly),
      detailNote: `Managed runtime (${paasElasticity.dailyInstanceHoursElastic} inst-hrs/day, peak ${paasElasticity.fixedPeakInstances}).`,
      instanceCount: paasElasticity.fixedPeakInstances,
    },
    {
      key: "saas",
      label: "SaaS Subscription",
      shortLabel: "SaaS",
      category: "SaaS",
      subtitle: `₹${ABES_RATE_CARD.saas.monthlyPerUser}/user/mo · ${input.users.toLocaleString("en-IN")} users`,
      compute: saasCompute,
      storage: saasStorage,
      transfer: saasTransfer,
      total: saasTotal,
      detailNote: input.applyRatesToSaas
        ? "External ABES storage & egress rates applied (stress test)."
        : "Storage & egress bundled inside per-seat SaaS licence.",
    },
    {
      key: "on-premise",
      label: `On-Premise (${onPremServersNeeded} server${onPremServersNeeded > 1 ? "s" : ""})`,
      shortLabel: "On-Prem",
      category: "On-Premise",
      subtitle: `₹2.4L/36 mo + ₹3k/mo upkeep each`,
      compute: onPremCompute,
      storage: storageMonthly,
      transfer: transferMonthly,
      total: onPremTotal,
      detailNote: `${onPremServersNeeded} × VM-Large equiv. (${ABES_RATE_CARD.onPrem.capacityRps} req/s each). Upfront CapEx ₹${(
        onPremServersNeeded * ABES_RATE_CARD.onPrem.capexOneTime
      ).toLocaleString("en-IN")}.`,
      instanceCount: onPremServersNeeded,
    },
  ];

  const lowestOption = rawOptions.reduce((best, curr) =>
    curr.total < best.total ? curr : best
  );

  const byKey = Object.fromEntries(rawOptions.map((o) => [o.key, o])) as Record<
    CostBreakdownOption["key"],
    CostBreakdownOption
  >;

  const recommendation = buildRecommendation({
    input,
    peakRps,
    peakToAvgRatio,
    options: byKey,
    mixedPlan,
  });

  const costComparison = rawOptions.map((opt) => ({
    ...opt,
    isLowest: opt.key === lowestOption.key,
    isRecommended: opt.key === recommendation.recommendedOptionKey,
  }));

  const breakEven = computeBreakEven(peakRps, storageMonthly, transferMonthly, {
    iaasOnDemand: byKey["iaas-on-demand"].total,
    iaasReserved: byKey["iaas-reserved"].total,
    iaasMixed: byKey["iaas-mixed"].total,
    paas: byKey.paas.total,
    saas: byKey.saas.total,
  });

  const config: EstimateConfigSnapshot = {
    targetUtilisation: SYSTEM_PARAMETERS.TARGET_UTILISATION,
    minInstances: SYSTEM_PARAMETERS.MIN_INSTANCES,
    scaleUpDelayHours: SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS,
    daysPerMonth: SYSTEM_PARAMETERS.DAYS_PER_MONTH,
    hoursPerMonth: SYSTEM_PARAMETERS.HOURS_PER_MONTH,
    reservedDiscount: ABES_RATE_CARD.reservedDiscount,
    storagePerGbMonth: ABES_RATE_CARD.storagePerGbMonth,
    transferOutPerGb: ABES_RATE_CARD.transferOutPerGb,
  };

  return {
    config,
    inputs: input,
    selectedVmSize,
    trafficSummary: {
      peakRps: roundMoney(peakRps),
      minRps: roundMoney(minRps),
      avgRps: roundMoney(avgRps),
      peakHour,
      peakToAvgRatio,
      totalDailyRequests,
    },
    costComparison,
    lowestOptionKey: lowestOption.key,
    elasticity: selectedElasticity,
    paasElasticity,
    iaasBySize,
    mixedPlan,
    breakEven,
    recommendation,
  };
}
