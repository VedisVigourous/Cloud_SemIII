/**
 * CloudWise — Single Source of Truth for System Parameters & ABES Cloud Rate Card.
 * All values match Page 1 of the Cloud Hackathon 2026 Problem 2 specification.
 *
 * Viva quick-edit guide:
 *   Change TARGET_UTILISATION, MIN_INSTANCES, SCALE_UP_DELAY_HOURS, or any rate
 *   below and every formula, chart, API response, and /how-we-decide table updates automatically.
 */

export const PROJECT_META = {
  name: "CloudWise",
  subtitle: "ABES Cloud Service-Model & Cost Advisor",
  studentName: "Vadanta Kumar Chauhaan",
  rollNo: "2500320101271",
  section: "CSE 3",
  courseCode: "25VA302",
  problemNumber: 2,
  repoUrl: "https://github.com/VedisVigourous/Cloud_SemIII",
} as const;

export const SYSTEM_PARAMETERS = {
  /** Target utilisation per instance (0.70 = 70%). */
  TARGET_UTILISATION: 0.70,
  /** Minimum running instances at every hour of the day. */
  MIN_INSTANCES: 1,
  /** Hours before a newly launched instance begins serving traffic. */
  SCALE_UP_DELAY_HOURS: 1,
  /** Simulation horizon in hours per day. */
  HOURS_PER_DAY: 24,
  /** Days in a standard billing month. */
  DAYS_PER_MONTH: 30,
  /** Total billable hours in a 30-day month (24 × 30 = 720). */
  HOURS_PER_MONTH: 720,
} as const;

export type IaaSVmSizeKey = "small" | "medium" | "large";

export interface IaaSVmSpec {
  key: IaaSVmSizeKey;
  label: string;
  shortLabel: string;
  vcpu: number;
  ramGb: number;
  specs: string;
  hourlyRate: number;
  capacityRps: number;
}

export const ABES_RATE_CARD = {
  currencySymbol: "₹",
  providerName: "ABES Cloud (Simulated)",
  iaas: {
    small: {
      key: "small",
      label: "IaaS VM Small",
      shortLabel: "VM Small",
      vcpu: 2,
      ramGb: 4,
      specs: "2 vCPU, 4 GB RAM",
      hourlyRate: 4,
      capacityRps: 100,
    },
    medium: {
      key: "medium",
      label: "IaaS VM Medium",
      shortLabel: "VM Medium",
      vcpu: 4,
      ramGb: 8,
      specs: "4 vCPU, 8 GB RAM",
      hourlyRate: 8,
      capacityRps: 200,
    },
    large: {
      key: "large",
      label: "IaaS VM Large",
      shortLabel: "VM Large",
      vcpu: 8,
      ramGb: 16,
      specs: "8 vCPU, 16 GB RAM",
      hourlyRate: 16,
      capacityRps: 400,
    },
  } satisfies Record<IaaSVmSizeKey, IaaSVmSpec>,
  /** Reserved IaaS discount applied to all 720 hours of the month (0.40 = 40% off). */
  reservedDiscount: 0.40,
  paas: {
    label: "PaaS App Instance",
    specs: "Managed runtime · scales 1 instance at a time",
    hourlyRate: 6,
    capacityRps: 150,
  },
  saas: {
    label: "SaaS Subscription",
    specs: "Turnkey managed app · unlimited request capacity",
    monthlyPerUser: 150,
  },
  onPrem: {
    label: "On-Premise Server (= VM Large)",
    specs: "8 vCPU, 16 GB RAM dedicated hardware",
    capexOneTime: 240_000,
    amortisationMonths: 36,
    monthlyPowerUpkeep: 3_000,
    capacityRps: 400,
  },
  storagePerGbMonth: 2,
  transferOutPerGb: 5,
} as const;

export const IAAS_SIZES: IaaSVmSpec[] = [
  ABES_RATE_CARD.iaas.small,
  ABES_RATE_CARD.iaas.medium,
  ABES_RATE_CARD.iaas.large,
];

export const BREAK_EVEN_HORIZON_MONTHS = 36;
