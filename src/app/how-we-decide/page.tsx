import { ABES_RATE_CARD, IAAS_SIZES, SYSTEM_PARAMETERS } from "@/config/cloudwise";
import { DECISION_RULES } from "@/lib/recommend";

export default function HowWeDecidePage() {
  const depRules = DECISION_RULES.filter((r) => r.kind === "deployment");
  const svcRules = DECISION_RULES.filter((r) => r.kind === "service");

  return (
    <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Masthead */}
      <div className="border-b border-rule pb-5 space-y-2">
        <div className="font-mono text-[10px] uppercase tracking-[0.16em] text-pine font-medium">
          Transparent Rules · Live Config · Cloud Economics
        </div>
        <h1 className="font-serif text-[34px] sm:text-[40px] font-medium tracking-tight text-ink leading-tight">
          How We Decide
        </h1>
        <p className="text-[14px] text-ink-soft max-w-3xl leading-relaxed">
          Every recommendation, elasticity number, and rupee total reads directly from{" "}
          <code className="font-mono text-[12px] bg-ledger px-1.5 py-0.5 rounded-[2px]">
            src/config/cloudwise.ts
          </code>{" "}
          and{" "}
          <code className="font-mono text-[12px] bg-ledger px-1.5 py-0.5 rounded-[2px]">
            src/lib/recommend.ts
          </code>
          . Nothing is hidden or hardcoded inside UI components.
        </p>
      </div>

      {/* System Parameters */}
      <section className="space-y-3">
        <h2 className="font-serif text-[24px] font-medium text-ink">1. System Parameters</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            {
              label: "Target Utilisation",
              value: `${Math.round(SYSTEM_PARAMETERS.TARGET_UTILISATION * 100)}%`,
              sub: "per active instance",
            },
            {
              label: "Minimum Instances",
              value: `${SYSTEM_PARAMETERS.MIN_INSTANCES}`,
              sub: "running every hour",
            },
            {
              label: "Scale-Up Delay",
              value: `${SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS} hour`,
              sub: "boot lag before serving",
            },
            {
              label: "Billing Month",
              value: `${SYSTEM_PARAMETERS.HOURS_PER_MONTH} hrs`,
              sub: `${SYSTEM_PARAMETERS.DAYS_PER_MONTH} days × 24 hours`,
            },
          ].map((item) => (
            <div key={item.label} className="bg-sheet border border-rule border-t-[2px] border-t-pine p-4 rounded-[2px]">
              <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                {item.label}
              </div>
              <div className="font-serif text-[28px] font-medium text-ink mt-1 tabular-nums">
                {item.value}
              </div>
              <div className="text-[12px] text-ink-soft">{item.sub}</div>
            </div>
          ))}
        </div>

        {/* Formula Callout */}
        <div className="bg-ledger border border-rule-strong p-4 rounded-[2px] font-mono text-[12px] sm:text-[13px] text-ink space-y-1.5">
          <div>
            <strong>Instances Needed(h)</strong> = max(
            <span className="text-pine">{SYSTEM_PARAMETERS.MIN_INSTANCES}</span>, ceiling(
            <span>rps(h)</span> ÷ (instance_capacity ×{" "}
            <span className="text-pine">{SYSTEM_PARAMETERS.TARGET_UTILISATION.toFixed(2)}</span>)))
          </div>
          <div className="text-[11px] text-ink-soft">
            SLA breach occurs at any hour where active serving instances (delayed by{" "}
            {SYSTEM_PARAMETERS.SCALE_UP_DELAY_HOURS}h boot queue) fall below Instances Needed(h).
          </div>
        </div>
      </section>

      {/* ABES Cloud Rate Card */}
      <section className="space-y-3">
        <h2 className="font-serif text-[24px] font-medium text-ink">
          2. ABES Cloud Rate Card (Simulated)
        </h2>
        <div className="bg-sheet border border-rule rounded-[2px] overflow-x-auto">
          <table className="w-full text-[13px] border-collapse">
            <thead>
              <tr className="bg-ledger border-b border-rule-strong font-mono text-[10px] uppercase tracking-[0.1em] text-ink-muted text-left">
                <th className="py-2.5 px-4">Option</th>
                <th className="py-2.5 px-4">Specs / Notes</th>
                <th className="py-2.5 px-4 text-right">Price</th>
                <th className="py-2.5 px-4 text-right">Capacity</th>
              </tr>
            </thead>
            <tbody>
              {IAAS_SIZES.map((spec) => (
                <tr key={spec.key} className="border-b border-rule">
                  <td className="py-2.5 px-4 font-medium text-ink">{spec.label}</td>
                  <td className="py-2.5 px-4 text-ink-soft">{spec.specs}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    ₹{spec.hourlyRate}/hr
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                    {spec.capacityRps} req/s
                  </td>
                </tr>
              ))}
              <tr className="border-b border-rule">
                <td className="py-2.5 px-4 font-medium text-ink">Reserved IaaS (any size)</td>
                <td className="py-2.5 px-4 text-ink-soft">Charged for all 720 hours/month</td>
                <td className="py-2.5 px-4 text-right font-mono">
                  {Math.round(ABES_RATE_CARD.reservedDiscount * 100)}% off
                </td>
                <td className="py-2.5 px-4 text-right font-mono">Same as OD</td>
              </tr>
              <tr className="border-b border-rule">
                <td className="py-2.5 px-4 font-medium text-ink">{ABES_RATE_CARD.paas.label}</td>
                <td className="py-2.5 px-4 text-ink-soft">{ABES_RATE_CARD.paas.specs}</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  ₹{ABES_RATE_CARD.paas.hourlyRate}/hr
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {ABES_RATE_CARD.paas.capacityRps} req/s
                </td>
              </tr>
              <tr className="border-b border-rule">
                <td className="py-2.5 px-4 font-medium text-ink">{ABES_RATE_CARD.saas.label}</td>
                <td className="py-2.5 px-4 text-ink-soft">{ABES_RATE_CARD.saas.specs}</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  ₹{ABES_RATE_CARD.saas.monthlyPerUser}/user/mo
                </td>
                <td className="py-2.5 px-4 text-right font-mono">Unlimited</td>
              </tr>
              <tr className="border-b border-rule">
                <td className="py-2.5 px-4 font-medium text-ink">{ABES_RATE_CARD.onPrem.label}</td>
                <td className="py-2.5 px-4 text-ink-soft">
                  ₹2,40,000 over {ABES_RATE_CARD.onPrem.amortisationMonths} mo + power/upkeep
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  ₹3,000/mo + CapEx
                </td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  {ABES_RATE_CARD.onPrem.capacityRps} req/s
                </td>
              </tr>
              <tr className="border-b border-rule">
                <td className="py-2.5 px-4 font-medium text-ink">Storage</td>
                <td className="py-2.5 px-4 text-ink-soft">Persistent block/object storage</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  ₹{ABES_RATE_CARD.storagePerGbMonth}/GB-mo
                </td>
                <td className="py-2.5 px-4 text-right font-mono">—</td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-medium text-ink">Data Transfer Out</td>
                <td className="py-2.5 px-4 text-ink-soft">Outbound internet egress</td>
                <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                  ₹{ABES_RATE_CARD.transferOutPerGb}/GB
                </td>
                <td className="py-2.5 px-4 text-right font-mono">—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="space-y-3">
        <h2 className="font-serif text-[24px] font-medium text-ink">
          3. Deployment Model Rules (Evaluated in Priority Order)
        </h2>
        <div className="space-y-2.5">
          {depRules.map((rule) => (
            <div
              key={rule.id}
              className="bg-sheet border border-rule p-4 rounded-[2px] flex flex-col sm:flex-row sm:items-start gap-3"
            >
              <div className="flex items-center gap-2 shrink-0 sm:w-44">
                <span className="font-mono text-[11px] bg-ink text-paper px-2 py-0.5 rounded-[1px]">
                  {rule.id}
                </span>
                <span className="font-mono text-[11px] font-semibold text-pine">
                  → {rule.outcome}
                </span>
              </div>
              <div className="space-y-1">
                <div className="font-medium text-[14px] text-ink">{rule.title}</div>
                <div className="font-mono text-[11px] text-ink-soft bg-paper border border-rule px-2 py-1 inline-block rounded-[1px]">
                  IF {rule.conditionText}
                </div>
                <p className="text-[13px] text-ink-soft leading-relaxed">{rule.rationale}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Service Model Rules */}
      <section className="space-y-3">
        <h2 className="font-serif text-[24px] font-medium text-ink">
          4. Service Model Rules (Evaluated in Priority Order)
        </h2>
        <div className="space-y-2.5">
          {svcRules.map((rule) => (
            <div
              key={rule.id}
              className="bg-sheet border border-rule p-4 rounded-[2px] flex flex-col sm:flex-row sm:items-start gap-3"
            >
              <div className="flex items-center gap-2 shrink-0 sm:w-44">
                <span className="font-mono text-[11px] bg-ink text-paper px-2 py-0.5 rounded-[1px]">
                  {rule.id}
                </span>
                <span className="font-mono text-[11px] font-semibold text-pine">
                  → {rule.outcome}
                </span>
              </div>
              <div className="space-y-1">
                <div className="font-medium text-[14px] text-ink">{rule.title}</div>
                <div className="font-mono text-[11px] text-ink-soft bg-paper border border-rule px-2 py-1 inline-block rounded-[1px]">
                  IF {rule.conditionText}
                </div>
                <p className="text-[13px] text-ink-soft leading-relaxed">{rule.rationale}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
