import assert from "node:assert/strict";
import test from "node:test";
import { ABES_RATE_CARD, SYSTEM_PARAMETERS } from "../src/config/cloudwise";
import {
  computeInstancesNeeded,
  estimateWorkload,
  simulateElasticity,
} from "../src/lib/calculator";
import { WORKLOAD_TEMPLATES } from "../src/lib/templates";

test("system parameters match Page 1 ABES Cloud specification", () => {
  assert.equal(SYSTEM_PARAMETERS.TARGET_UTILISATION, 0.70);
  assert.equal(SYSTEM_PARAMETERS.MIN_INSTANCES, 1);
  assert.equal(SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS, 1);
  assert.equal(SYSTEM_PARAMETERS.HOURS_PER_MONTH, 720);
  assert.equal(ABES_RATE_CARD.iaas.small.hourlyRate, 4);
  assert.equal(ABES_RATE_CARD.iaas.small.capacityRps, 100);
  assert.equal(ABES_RATE_CARD.iaas.medium.hourlyRate, 8);
  assert.equal(ABES_RATE_CARD.iaas.medium.capacityRps, 200);
  assert.equal(ABES_RATE_CARD.iaas.large.hourlyRate, 16);
  assert.equal(ABES_RATE_CARD.iaas.large.capacityRps, 400);
  assert.equal(ABES_RATE_CARD.reservedDiscount, 0.40);
  assert.equal(ABES_RATE_CARD.paas.hourlyRate, 6);
  assert.equal(ABES_RATE_CARD.paas.capacityRps, 150);
  assert.equal(ABES_RATE_CARD.saas.monthlyPerUser, 150);
  assert.equal(ABES_RATE_CARD.onPrem.capexOneTime, 240_000);
  assert.equal(ABES_RATE_CARD.onPrem.amortisationMonths, 36);
  assert.equal(ABES_RATE_CARD.onPrem.monthlyPowerUpkeep, 3_000);
  assert.equal(ABES_RATE_CARD.storagePerGbMonth, 2);
  assert.equal(ABES_RATE_CARD.transferOutPerGb, 5);
});

test("computeInstancesNeeded enforces 70% target, min 1, and exact floating-point ceiling", () => {
  assert.equal(computeInstancesNeeded(0, 100), 1);
  assert.equal(computeInstancesNeeded(70, 100), 1); // exact multiple
  assert.equal(computeInstancesNeeded(70.1, 100), 2);
  assert.equal(computeInstancesNeeded(140, 200), 1); // exact multiple
  assert.equal(computeInstancesNeeded(280, 400), 1); // exact multiple
  assert.equal(computeInstancesNeeded(105, 150), 1); // PaaS exact multiple
  assert.equal(computeInstancesNeeded(106, 150), 2);
  assert.equal(computeInstancesNeeded(210, 100), 3);
});

test("scale-up delay produces exact SLA breach hours and delay=0 eliminates breaches", () => {
  const curve = [
    50, 50, 280, 280, 50, 50, 50, 50,
    50, 50, 50, 50, 50, 50, 50, 50,
    50, 50, 50, 50, 50, 50, 50, 50,
  ];
  const sim1 = simulateElasticity(curve, {
    unitLabel: "VM Small",
    capacityRps: 100,
    hourlyRate: 4,
    scaleUpDelayHours: 1,
  });
  // At hour 2 traffic jumps from 1 needed -> 4 needed; 1h delay means breach at hour 2 only.
  assert.equal(sim1.slaBreachHours, 1);
  assert.deepEqual(sim1.breachHourIndices, [2]);
  assert.equal(sim1.hourly[2].serving, 1);
  assert.equal(sim1.hourly[2].needed, 4);
  assert.equal(sim1.hourly[3].serving, 4);
  assert.equal(sim1.hourly[4].serving, 1);

  const sim0 = simulateElasticity(curve, {
    unitLabel: "VM Small",
    capacityRps: 100,
    hourlyRate: 4,
    scaleUpDelayHours: 0,
  });
  assert.equal(sim0.slaBreachHours, 0);
});

test("reserved IaaS applies 40% discount across all 720 hours", () => {
  const flatCurve = new Array<number>(24).fill(70); // 1 VM Small every hour
  const result = estimateWorkload({
    users: 100,
    trafficCurve: flatCurve,
    storageGb: 100,
    transferOutGb: 50,
    needsOsControl: true,
    dataMustStayOnCampus: false,
    communityMode: false,
    preferredVmSize: "small",
    applyRatesToSaas: false,
  });

  const od = result.costComparison.find((c) => c.key === "iaas-on-demand")!;
  const res = result.costComparison.find((c) => c.key === "iaas-reserved")!;

  assert.equal(od.compute, 1 * 720 * 4);
  assert.equal(res.compute, 1 * 720 * 4 * 0.6);
  assert.equal(od.storage, 200);
  assert.equal(od.transfer, 250);
  assert.equal(od.total, 2880 + 200 + 250);
  assert.equal(res.total, 1728 + 200 + 250);
  assert.equal(result.elasticity.overProvisioningWastePct, 0);
  assert.equal(result.elasticity.slaBreachHours, 0);
});

test("mixed plan optimizer is always less than or equal to pure On-Demand and Reserved", () => {
  for (const template of WORKLOAD_TEMPLATES) {
    const result = estimateWorkload(template.input);
    const vmKey = result.mixedPlan.vmSize;
    assert.ok(
      result.mixedPlan.totalMonthly <= result.iaasBySize[vmKey].onDemandTotal + 0.01,
      `Mixed plan exceeded On-Demand for ${template.key}`
    );
    assert.ok(
      result.mixedPlan.totalMonthly <= result.iaasBySize[vmKey].reservedTotal + 0.01,
      `Mixed plan exceeded Reserved for ${template.key}`
    );
  }
});

test("recommendation engine maps templates to expected deployment and service models", () => {
  const byKey = Object.fromEntries(
    WORKLOAD_TEMPLATES.map((t) => [t.key, estimateWorkload(t.input)])
  );
  assert.equal(byKey["college-erp"].recommendation.deploymentModel, "Hybrid");
  assert.equal(byKey["college-erp"].recommendation.serviceModel, "IaaS");
  assert.equal(byKey["food-delivery"].recommendation.deploymentModel, "Public");
  assert.equal(byKey["startup-crm"].recommendation.serviceModel, "SaaS");
  assert.equal(byKey["aktu-consortium"].recommendation.deploymentModel, "Community");
});

test("on-premise break-even calculation returns sane crossover horizon", () => {
  const highSteady = estimateWorkload({
    users: 1000,
    trafficCurve: new Array<number>(24).fill(260), // 1 VM Large full load 24/7
    storageGb: 500,
    transferOutGb: 200,
    needsOsControl: true,
    dataMustStayOnCampus: false,
    communityMode: false,
    preferredVmSize: "large",
    applyRatesToSaas: false,
  });
  // Cloud OD compute = 1*720*16 = 11,520/mo vs On-Prem opex 3,000/mo -> saves 8,520/mo -> 240k/8520 ≈ 28.2 mo
  assert.equal(highSteady.breakEven.onPremServersNeeded, 1);
  assert.equal(highSteady.breakEven.crossoverVsOnDemand, 29);
  assert.ok(
    highSteady.breakEven.exactMonthsVsOnDemand! > 28 &&
      highSteady.breakEven.exactMonthsVsOnDemand! < 29
  );
});
