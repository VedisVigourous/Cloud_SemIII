import type { WorkloadInput } from "./types";

export interface WorkloadTemplate {
  key: string;
  label: string;
  tag: string;
  summary: string;
  input: WorkloadInput;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    key: "college-erp",
    label: "College ERP",
    tag: "Hybrid · Exam Rush",
    summary: "800 students checking schedules & exam results with strict campus data residency.",
    input: {
      name: "ABES College ERP Portal",
      description: "Academic records & exam portal with morning and afternoon result-day spikes.",
      templateKey: "college-erp",
      users: 800,
      trafficCurve: [
        18, 12, 10, 10, 14, 24, 48, 95, 190, 320, 380, 290,
        240, 260, 210, 275, 340, 230, 145, 95, 70, 50, 34, 22,
      ],
      storageGb: 1200,
      transferOutGb: 850,
      needsOsControl: true,
      dataMustStayOnCampus: true,
      communityMode: false,
      preferredVmSize: "auto",
      applyRatesToSaas: false,
    },
  },
  {
    key: "food-delivery",
    label: "Food Delivery",
    tag: "Public · Spiky Peaks",
    summary: "1,500 hostel students ordering during sharp lunch and midnight canteen rushes.",
    input: {
      name: "Campus Crave Delivery",
      description: "Hyper-local hostel food ordering app with sharp 12 PM and 8 PM spikes.",
      templateKey: "food-delivery",
      users: 1500,
      trafficCurve: [
        65, 40, 20, 10, 8, 12, 22, 38, 65, 75, 95, 220,
        460, 410, 150, 80, 95, 140, 260, 520, 480, 310, 190, 120,
      ],
      storageGb: 350,
      transferOutGb: 620,
      needsOsControl: false,
      dataMustStayOnCampus: false,
      communityMode: false,
      preferredVmSize: "auto",
      applyRatesToSaas: false,
    },
  },
  {
    key: "lab-judge",
    label: "Lab Judge",
    tag: "IaaS · OS Control",
    summary: "Coding lab sandbox requiring custom Linux kernel isolation during daytime classes.",
    input: {
      name: "ABES Code Judge & Sandbox",
      description: "Containerised C++/Python evaluator needing root/kernel control across lab slots.",
      templateKey: "lab-judge",
      users: 320,
      trafficCurve: [
        8, 6, 5, 5, 5, 8, 14, 30, 130, 210, 240, 220,
        150, 225, 245, 210, 180, 90, 45, 35, 28, 22, 16, 10,
      ],
      storageGb: 600,
      transferOutGb: 240,
      needsOsControl: true,
      dataMustStayOnCampus: false,
      communityMode: false,
      preferredVmSize: "auto",
      applyRatesToSaas: false,
    },
  },
  {
    key: "startup-crm",
    label: "Startup CRM",
    tag: "SaaS · Low Ops",
    summary: "Small E-Cell incubation founding team with steady workflows where turnkey SaaS wins on TCO.",
    input: {
      name: "E-Cell Incubation CRM",
      description: "Internal startup lead tracker and mentor calendar for a 15-member founding team.",
      templateKey: "startup-crm",
      users: 15,
      trafficCurve: [
        6, 4, 3, 3, 4, 6, 10, 18, 32, 48, 56, 52,
        40, 46, 58, 62, 54, 42, 28, 20, 14, 10, 8, 6,
      ],
      storageGb: 250,
      transferOutGb: 120,
      needsOsControl: false,
      dataMustStayOnCampus: false,
      communityMode: false,
      preferredVmSize: "auto",
      applyRatesToSaas: false,
    },
  },
  {
    key: "aktu-consortium",
    label: "AKTU Portal",
    tag: "Community · Shared",
    summary: "Multi-college placement & question-bank exchange shared across partner campuses.",
    input: {
      name: "AKTU Shared Placement Exchange",
      description: "Shared consortium workload across partner engineering colleges with uniform rules.",
      templateKey: "aktu-consortium",
      users: 600,
      trafficCurve: [
        14, 10, 10, 12, 16, 28, 55, 110, 180, 210, 225, 215,
        195, 205, 215, 220, 205, 170, 125, 85, 60, 42, 28, 18,
      ],
      storageGb: 950,
      transferOutGb: 480,
      needsOsControl: false,
      dataMustStayOnCampus: false,
      communityMode: true,
      preferredVmSize: "auto",
      applyRatesToSaas: false,
    },
  },
];

export const DEFAULT_WORKLOAD: WorkloadInput = WORKLOAD_TEMPLATES[0].input;
