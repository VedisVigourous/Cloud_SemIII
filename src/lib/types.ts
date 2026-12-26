import type { IaaSVmSizeKey } from "@/config/cloudwise";

export type PreferredVmOption = "auto" | IaaSVmSizeKey;
export type ServiceModel = "IaaS" | "PaaS" | "SaaS";
export type DeploymentModel = "Public" | "Private" | "Hybrid" | "Community";

export interface WorkloadInput {
  name?: string;
  description?: string;
  templateKey?: string;
  users: number;
  /** Exactly 24 hourly request-per-second figures (hour 00 through hour 23). */
  trafficCurve: number[];
  storageGb: number;
  transferOutGb: number;
  needsOsControl: boolean;
  dataMustStayOnCampus: boolean;
  communityMode: boolean;
  preferredVmSize: PreferredVmOption;
  /** When false (default), SaaS bundles storage and egress into its per-user fee. */
  applyRatesToSaas: boolean;
}

export interface HourlyElasticityPoint {
  hour: number;
  label: string;
  rps: number;
  needed: number;
  serving: number;
  fixedPeak: number;
  effectiveCapacityRps: number;
  rawCapacityRps: number;
  utilisationPct: number;
  isSlaBreach: boolean;
  shortfallRps: number;
  launchingNow: number;
}

export interface ElasticitySimulation {
  unitLabel: string;
  capacityRps: number;
  effectiveCapacityRps: number;
  hourlyRate: number;
  hourly: HourlyElasticityPoint[];
  minInstancesUsed: number;
  fixedPeakInstances: number;
  dailyInstanceHoursElastic: number;
  dailyInstanceHoursFixed: number;
  overProvisioningWastePct: number;
  monthlyComputeElastic: number;
  monthlyComputeFixed: number;
  moneySavedByScaling: number;
  slaBreachHours: number;
  breachHourIndices: number[];
  peakRps: number;
  avgRps: number;
  peakToAvgRatio: number;
}

export type CostOptionKey =
  | "iaas-on-demand"
  | "iaas-reserved"
  | "iaas-mixed"
  | "paas"
  | "saas"
  | "on-premise";

export interface CostBreakdownOption {
  key: CostOptionKey;
  label: string;
  shortLabel: string;
  category: "IaaS" | "PaaS" | "SaaS" | "On-Premise";
  subtitle: string;
  compute: number;
  storage: number;
  transfer: number;
  total: number;
  detailNote: string;
  vmSize?: IaaSVmSizeKey;
  instanceCount?: number;
  reservedCount?: number;
  maxBurstCount?: number;
  isLowest?: boolean;
  isRecommended?: boolean;
}

export interface MixedPlanPoint {
  reservedInstances: number;
  reservedMonthly: number;
  burstMonthly: number;
  computeMonthly: number;
  totalMonthly: number;
  burstInstanceHoursDay: number;
  isOptimal: boolean;
}

export interface MixedPlanResult {
  vmSize: IaaSVmSizeKey;
  vmLabel: string;
  reservedInstances: number;
  maxBurstInstances: number;
  peakInstances: number;
  reservedMonthly: number;
  burstMonthly: number;
  computeMonthly: number;
  storageMonthly: number;
  transferMonthly: number;
  totalMonthly: number;
  savingsVsOnDemand: number;
  savingsVsReserved: number;
  savingsPctVsOnDemand: number;
  curve: MixedPlanPoint[];
  allSizesSummary: Array<{
    vmSize: IaaSVmSizeKey;
    vmLabel: string;
    reservedInstances: number;
    maxBurstInstances: number;
    totalMonthly: number;
    onDemandTotal: number;
    reservedTotal: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremise: number;
  iaasOnDemand: number;
  iaasReserved: number;
  iaasMixed: number;
  paas: number;
  saas: number;
}

export interface BreakEvenResult {
  onPremServersNeeded: number;
  onPremCapexTotal: number;
  onPremMonthlyOpex: number;
  onPremAmortisedMonthly: number;
  horizonMonths: number;
  series: BreakEvenPoint[];
  crossoverVsOnDemand: number | null;
  crossoverVsMixed: number | null;
  crossoverVsPaas: number | null;
  crossoverVsReserved: number | null;
  exactMonthsVsOnDemand: number | null;
  exactMonthsVsMixed: number | null;
  exactMonthsVsPaas: number | null;
}

export interface RuleDefinition {
  id: string;
  kind: "deployment" | "service";
  priority: number;
  title: string;
  conditionText: string;
  outcome: string;
  rationale: string;
}

export interface RuleEvaluationTrace extends RuleDefinition {
  matched: boolean;
  selected: boolean;
  evidence: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  recommendedOptionKey: CostOptionKey;
  recommendedPlanLabel: string;
  monthlyEstimate: number;
  headlineReason: string;
  tradeoffNote: string;
  triggeredRuleIds: string[];
  deploymentTrace: RuleEvaluationTrace[];
  serviceTrace: RuleEvaluationTrace[];
}

export interface EstimateConfigSnapshot {
  targetUtilisation: number;
  minInstances: number;
  scaleUpDelayHours: number;
  daysPerMonth: number;
  hoursPerMonth: number;
  reservedDiscount: number;
  storagePerGbMonth: number;
  transferOutPerGb: number;
}

export interface EstimateResult {
  config: EstimateConfigSnapshot;
  inputs: WorkloadInput;
  selectedVmSize: IaaSVmSizeKey;
  trafficSummary: {
    peakRps: number;
    minRps: number;
    avgRps: number;
    peakHour: number;
    peakToAvgRatio: number;
    totalDailyRequests: number;
  };
  costComparison: CostBreakdownOption[];
  lowestOptionKey: CostOptionKey;
  elasticity: ElasticitySimulation;
  paasElasticity: ElasticitySimulation;
  iaasBySize: Record<
    IaaSVmSizeKey,
    {
      elasticity: ElasticitySimulation;
      onDemandTotal: number;
      reservedTotal: number;
    }
  >;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenResult;
  recommendation: RecommendationResult;
}

export interface SavedScenarioSummary {
  id: string;
  name: string;
  description: string;
  templateKey: string | null;
  recommendedService: ServiceModel;
  recommendedDeployment: DeploymentModel;
  monthlyBestCost: number;
  peakRps: number;
  slaBreachHours: number;
  users: number;
  createdAt: string;
}

export interface SavedScenarioRecord extends SavedScenarioSummary {
  inputs: WorkloadInput;
  result: EstimateResult;
  shareUrl: string;
}
