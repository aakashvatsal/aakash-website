"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock3,
  ExternalLink,
  FlaskConical,
  Loader2,
  Search,
  Settings2,
  Target,
} from "lucide-react";
import type {
  OpportunityIdea,
  OpportunityOverview,
  OpportunitySettings,
} from "@/types/opportunity";

const API = "/api/admin/backend/hsakaa/private/opportunities";
const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
const panel = "rounded-2xl border border-white/10 bg-[#0b1015]";
const button =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";
const primary = button + " bg-[#C6FF32] text-black hover:bg-[#d4ff6b]";
const secondary =
  button + " border border-white/15 bg-white/5 text-white hover:bg-white/10";
const input =
  "w-full rounded-xl border border-white/15 bg-[#06090c] px-3 py-2.5 text-sm text-white outline-none focus:border-[#C6FF32]";
const modeLabel = (mode: string) =>
  mode === "automation_first" ? "Automation-first" : "Operator-run";
const decisionLabel = (status: string) =>
  status === "proceed"
    ? "Proceeding"
    : status === "rejected"
      ? "Rejected"
      : "Awaiting your decision";
const phaseNames: Record<string, string> = {
  days_1_7: "Days 1–7 · Validate",
  days_8_30: "Days 8–30 · First customers",
  days_31_60: "Days 31–60 · Repeatable delivery",
  days_61_90: "Days 61–90 · Automation / handover",
};
async function request<T>(path = "", options?: RequestInit): Promise<T> {
  const response = await fetch(API + path, {
    cache: "no-store",
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const raw = await response.text();
  let data: unknown;
  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    throw new Error(
      `Opportunity Studio returned an invalid response (HTTP ${response.status}). Check that the backend has been restarted with the new module.`,
    );
  }
  if (!response.ok) {
    const message =
      data && typeof data === "object" && "message" in data
        ? (data as { message: unknown }).message
        : null;
    throw new Error(
      Array.isArray(message)
        ? message.join("; ")
        : typeof message === "string"
          ? message
          : `Request failed (HTTP ${response.status}).`,
    );
  }
  if (data === null)
    throw new Error("The backend returned an empty response. Please retry.");
  return data as T;
}
function Section({
  title,
  children,
  open = false,
}: {
  title: string;
  children: ReactNode;
  open?: boolean;
}) {
  return (
    <details open={open} className={panel + " group overflow-hidden"}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-semibold [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="size-5 shrink-0 text-zinc-400 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-5 border-t border-white/10 px-5 py-5 text-sm leading-relaxed text-zinc-300">
        {children}
      </div>
    </details>
  );
}
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <h4 className="mb-1 text-xs font-semibold text-zinc-400">{label}</h4>
      <div className="whitespace-pre-line break-words text-zinc-100">
        {children}
      </div>
    </div>
  );
}
function Fields({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {items.map(([label, content]) => (
        <Field key={label} label={label}>
          {content}
        </Field>
      ))}
    </div>
  );
}
function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2 pl-5 list-disc">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
function References({ ids, idea }: { ids: string[]; idea: OpportunityIdea }) {
  return (
    <span className="ml-1 inline-flex flex-wrap gap-1">
      {ids.map((id) => {
        const source = idea.sources.find((s) => s.id === id);
        return source ? (
          <a
            key={id}
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded bg-[#C6FF32]/10 px-1.5 py-0.5 text-xs text-[#C6FF32] hover:underline"
            title={source.title}
          >
            {id}
          </a>
        ) : null;
      })}
    </span>
  );
}
function DetailedBusinessCase({ idea }: { idea: OpportunityIdea }) {
  const d = idea.explanation;
  if (!d) return null;
  const { problem, solution, examples, execution } = d;
  const e = idea.economics,
    p = idea.plan.economics;
  const exampleLabels = {
    normal_delivery: "Customer walkthrough",
    exception_handling: "When something goes wrong",
    first_sale: "How the first sale works",
  };
  return (
    <div className="space-y-4">
      <section className={panel + " p-5 sm:p-7"}>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
              The business problem
            </p>
            <h3 className="text-xl font-semibold">Who needs this, and why?</h3>
            <Field label="Customer and buyer">{problem.customer}</Field>
            <Field label="When the problem occurs">{problem.trigger}</Field>
            <Field label="How it is handled today">
              {problem.currentProcess}
            </Field>
            <Field label="What breaks and what it costs them">
              {problem.painAndCost}
            </Field>
            <Field label="Why they might pay">{problem.willingnessToPay}</Field>
          </div>
          <div className="space-y-4 border-white/10 lg:border-l lg:pl-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#C6FF32]">
              The proposed solution
            </p>
            <h3 className="text-xl font-semibold">What we actually sell</h3>
            <p className="text-base leading-relaxed text-zinc-200">
              {solution.offer}
            </p>
            <Field label="Before vs. after">{solution.beforeAndAfter}</Field>
            <Field label="How it delivers the result">
              {solution.deliveryMechanism}
            </Field>
            <Field label="What it does not do">{solution.boundaries}</Field>
            <div className="rounded-lg border border-white/10 bg-white/[0.035] p-4">
              <Field label="Evidence vs. untested assumptions">
                {problem.evidenceAndUnknowns}
              </Field>
              <div className="mt-2">
                <References
                  ids={[
                    ...new Set(
                      idea.plan.demandSignals.flatMap((s) => s.sourceIds),
                    ),
                  ]}
                  idea={idea}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      <Section title="How the solution works — from input to result" open>
        <ol className="space-y-3">
          {solution.steps.map((step, i) => (
            <li
              key={i}
              className="grid gap-3 rounded-xl border border-white/10 p-4 sm:grid-cols-[34px_minmax(0,1fr)]"
            >
              <span className="grid size-8 place-items-center rounded-full border border-lime-300/30 bg-lime-300/10 font-bold text-[#C6FF32]">
                {i + 1}
              </span>
              <div>
                <h4 className="mb-3 font-semibold">{step.step}</h4>
                <div className="grid gap-3 md:grid-cols-3">
                  <Field label="Customer">{step.customer}</Field>
                  <Field label="System / operator">{step.system}</Field>
                  <Field label="Result">{step.result}</Field>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <Section title="Worked examples" open>
        <p className="text-sm text-zinc-400">
          Fictional situations to show how the proposed business would work —
          not customers, testimonials or proven results.
        </p>
        {examples.map((example) => (
          <article
            key={example.kind}
            className="space-y-4 rounded-xl border border-white/10 bg-white/[0.025] p-4 sm:p-5"
          >
            <div>
              <p className="text-xs font-semibold text-[#C6FF32]">
                {exampleLabels[example.kind]}
              </p>
              <h4 className="mt-1 text-lg font-semibold">{example.title}</h4>
              <p className="mt-2 text-sm leading-relaxed text-zinc-300">
                {example.scenario}
              </p>
            </div>
            <Field label="Example input">{example.input}</Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-amber-500/[0.06] p-3">
                <Field label="Without our product">{example.oldWay}</Field>
              </div>
              <div className="rounded-lg bg-lime-400/[0.06] p-3">
                <Field label="With our product">{example.newWay}</Field>
              </div>
            </div>
            <div className="rounded-lg border border-lime-300/20 bg-[#06090c] p-4">
              <Field label="Example of what the customer receives">
                {example.output}
              </Field>
            </div>
            <Fields
              items={[
                ["What success would look like", example.outcomeToMeasure],
                ["Assumption to validate", example.assumption],
              ]}
            />
          </article>
        ))}
      </Section>
      <Section title="How we make money and get the first customers" open>
        <Fields
          items={[
            ["Offer and payment", execution.offerAndBilling],
            [
              "First ten customers (validation hypothesis)",
              execution.firstTenCustomers,
            ],
          ]}
        />
        <div className="rounded-xl border border-white/10 p-4">
          <p className="mb-3 text-sm font-semibold">
            Illustrative monthly unit economics — existing plan assumptions
          </p>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Average revenue / customer">
              {money(p.avgMonthlyRevenuePerCustomerInr)}
            </Field>
            <Field label="Variable cost / customer">
              {money(p.variableCostPerCustomerInr)}
            </Field>
            <Field label="Contribution / customer">
              {money(e.contributionPerCustomerInr)}
            </Field>
          </div>
          <p className="mt-3 text-sm text-zinc-400">
            {money(e.monthlyFixedInr)} monthly fixed and operator costs ÷{" "}
            {money(e.contributionPerCustomerInr)} contribution per customer ={" "}
            {e.breakEvenCustomers} paying customers to break even (rounded up).
            Estimates, not forecasts; see full economics below.
          </p>
        </div>
      </Section>
      <Section title="Practical execution plan" open>
        <Field label="Build order for the minimum viable product">
          {execution.mvpBuildOrder}
        </Field>
        <h4 className="font-semibold">First week — validate before building</h4>
        <div className="space-y-2">
          {execution.firstWeek.map((task, i) => (
            <div key={i} className="rounded-xl border border-white/10 p-4">
              <p className="font-semibold">{task.task}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <Field label="Responsible">{task.who}</Field>
                <Field label="Deliverable">{task.deliverable}</Field>
                <Field label="Pass gate">{task.passGate}</Field>
              </div>
            </div>
          ))}
        </div>
        <Fields
          items={[
            ["A typical working day", execution.dayToDay],
            ["How handover actually works", execution.handoverExample],
            ["If delivery fails", execution.failureResponse],
            ["Evidence needed before proceeding", execution.validationDecision],
          ]}
        />
      </Section>
    </div>
  );
}
function Report({ idea }: { idea: OpportunityIdea }) {
  const p = idea.plan,
    e = idea.economics;
  return (
    <div className="space-y-4">
      <div className={panel + " overflow-hidden"}>
        <div className="border-b border-white/10 p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="rounded-full bg-[#C6FF32]/10 px-2.5 py-1 text-[#C6FF32]">
              {modeLabel(p.operations.mode)}
            </span>
            <span>{p.category}</span>
            <span>•</span>
            <span>Researched {idea.researchDate}</span>
          </div>
          <h2 className="mt-4 text-2xl font-semibold tracking-tight sm:text-4xl">
            {p.title}
          </h2>
          <p className="mt-3 max-w-4xl whitespace-pre-line text-base leading-relaxed text-zinc-300">
            {p.oneLiner}
          </p>
        </div>
        <div className="grid divide-y divide-white/10 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4">
          {(
            [
              ["Launch + validation", money(e.upfrontBudgetInr)],
              [
                "Your time after handover",
                p.operations.ownerHoursPerWeek + " hrs / week",
              ],
              ["Monthly fixed + operator", money(e.monthlyFixedInr)],
              [
                "Break-even customers",
                e.breakEvenCustomers.toLocaleString("en-IN"),
              ],
            ] as const
          ).map(([label, value]) => (
            <div key={label} className="border-white/10 p-5 sm:border-r">
              <div className="text-xs text-zinc-400">{label}</div>
              <div className="mt-2 text-xl font-semibold tabular-nums">
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>
      <DetailedBusinessCase idea={idea} />
      <div className="rounded-2xl border border-[#C6FF32]/30 bg-[#10170e] p-5 sm:p-7">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#C6FF32]">
          <Target className="size-5" /> North Star metric
        </div>
        <h3 className="mt-2 text-2xl font-semibold">{p.northStar.metric}</h3>
        <p className="mt-2 text-sm text-zinc-300">{p.northStar.definition}</p>
        <div className="mt-5">
          <Fields
            items={[
              ["Formula", p.northStar.formula],
              [
                "Data source & cadence",
                p.northStar.measurementSource + " · " + p.northStar.frequency,
              ],
              ["Day 30 target (assumption)", p.northStar.day30Target],
              ["Day 90 target (assumption)", p.northStar.day90Target],
              [
                "Guardrails",
                <Bullets key="guardrails" items={p.northStar.guardrails} />,
              ],
            ]}
          />
        </div>
      </div>
      <Section title="Executive business case" open={!idea.explanation}>
        <Fields
          items={[
            ["Problem", p.executiveCase.problem],
            ["Target buyer", p.executiveCase.buyer],
            ["Solution", p.executiveCase.solution],
            ["Why now", p.executiveCase.whyNow],
            [
              "Why this fits your startups and time",
              p.executiveCase.founderFit,
            ],
            ["Target market", p.executiveCase.geography],
            ["Business model", p.executiveCase.businessModel],
            [
              "Why this over alternatives",
              p.executiveCase.whyThisOverAlternatives,
            ],
          ]}
        />
      </Section>
      <Section title="Demand, market evidence & sizing" open>
        {p.demandSignals.map((item, i) => (
          <div key={i} className="rounded-xl border border-white/10 p-4">
            <p className="text-white">
              {item.finding}
              <References ids={item.sourceIds} idea={idea} />
            </p>
            <p className="mt-2 text-zinc-400">{item.implication}</p>
          </div>
        ))}
        <Fields
          items={[
            ["Initial customer segment", p.marketSizing.beachhead],
            ["Bottom-up sizing method", p.marketSizing.bottomUpMethod],
            ["Assumptions", p.marketSizing.assumptions],
            ["Limitations", p.marketSizing.limitations],
          ]}
        />
      </Section>
      <Section title="Competitive landscape & what we can do better" open>
        <div className="grid gap-3 lg:grid-cols-2">
          {p.competitors.map((c) => (
            <div
              key={c.name}
              className="space-y-3 rounded-xl border border-white/10 p-4"
            >
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-base font-semibold text-white">{c.name}</h3>
                <span className="text-xs uppercase text-zinc-400">
                  {c.type}
                </span>
                <References ids={c.sourceIds} idea={idea} />
              </div>
              <Field label="Offer">{c.offer}</Field>
              <Field label="Published pricing / unknown">{c.pricing}</Field>
              <Field label="Strength">{c.strength}</Field>
              <Field label="Gap to validate">{c.gapHypothesis}</Field>
            </div>
          ))}
        </div>
        <h3 className="text-base font-semibold text-white">
          Proposed advantages
        </h3>
        {p.differentiation.map((d, i) => (
          <div key={i} className="border-l-2 border-[#C6FF32]/40 pl-4">
            <h4 className="mb-3 font-semibold text-white">{d.advantage}</h4>
            <Fields
              items={[
                ["Customer benefit", d.customerBenefit],
                ["How to build", d.howToBuild],
                ["How to prove it", d.validation],
              ]}
            />
          </div>
        ))}
      </Section>
      <Section title="Product, MVP & technical architecture">
        <Fields
          items={[
            ["MVP scope", p.product.mvp],
            ["Customer journey", p.product.userJourney],
            ["Architecture", p.product.architecture],
            ["Out of scope", p.product.notInMvp],
            ["Defensibility", p.product.defensibility],
          ]}
        />
      </Section>
      <Section title="Go-to-market & distribution">
        <Field label="Positioning">{p.goToMarket.positioning}</Field>
        {p.goToMarket.channels.map((c, i) => (
          <div key={i} className="rounded-xl border border-white/10 p-4">
            <h4 className="mb-3 font-semibold text-white">{c.channel}</h4>
            <Fields
              items={[
                ["Experiment", c.experiment],
                ["Success gate", c.successGate],
              ]}
            />
          </div>
        ))}
        <Fields
          items={[
            ["Sales process", p.goToMarket.salesProcess],
            ["Retention", p.goToMarket.retention],
          ]}
        />
      </Section>
      <Section title="Unit economics & monthly scenarios" open>
        <p className="text-amber-200/90">
          Illustrative estimates in INR, not a forecast. Operating profit is
          before tax and does not include an owner salary.
        </p>
        <Fields
          items={[
            ["Validation budget", money(p.economics.validationBudgetInr)],
            ["Setup budget", money(p.economics.setupBudgetInr)],
            [
              "Monthly average revenue / customer",
              money(p.economics.avgMonthlyRevenuePerCustomerInr),
            ],
            [
              "Variable cost / customer",
              money(p.economics.variableCostPerCustomerInr),
            ],
            ["Contribution / customer", money(e.contributionPerCustomerInr)],
            [
              "Monthly fixed cost (excl. operator)",
              money(p.economics.fixedMonthlyInr),
            ],
            ["Monthly operator cost", money(p.economics.operatorMonthlyInr)],
            ["Break-even paying customers", e.breakEvenCustomers],
          ]}
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[570px] text-left text-sm tabular-nums">
            <thead className="text-xs text-zinc-400">
              <tr>
                {[
                  "Scenario",
                  "Customers",
                  "Revenue",
                  "Variable cost",
                  "Fixed cost",
                  "Est. profit",
                ].map((x) => (
                  <th key={x} className="p-3 font-medium">
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {e.scenarios.map((s) => (
                <tr key={s.label} className="border-t border-white/10">
                  <th className="p-3 font-medium capitalize">{s.label}</th>
                  <td className="p-3">{s.customers}</td>
                  <td className="p-3">{money(s.revenueInr)}</td>
                  <td className="p-3">{money(s.variableCostInr)}</td>
                  <td className="p-3">{money(s.fixedCostInr)}</td>
                  <td
                    className={
                      "p-3 font-semibold " +
                      (s.estimatedOperatingProfitInr >= 0
                        ? "text-[#C6FF32]"
                        : "text-rose-300")
                    }
                  >
                    {money(s.estimatedOperatingProfitInr)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Fields
          items={[
            ["Financial assumptions", p.economics.assumptions],
            ["Cash-flow risks", p.economics.cashFlowRisks],
          ]}
        />
      </Section>
      <Section title="Automation, operator responsibilities & handover" open>
        <Fields
          items={[
            ["Founder setup time", p.operations.ownerSetupHours + " hours"],
            [
              "Founder ongoing oversight",
              p.operations.ownerHoursPerWeek + " hours/week",
            ],
            [
              "Operator / human time",
              p.operations.operatorHoursPerWeek + " hours/week",
            ],
            ["Coverage & limits", p.operations.coverageExplanation],
          ]}
        />
        {p.operations.workflows.map((w, i) => (
          <div key={i} className="rounded-xl border border-white/10 p-4">
            <h4 className="mb-3 font-semibold text-white">{w.process}</h4>
            <Fields
              items={[
                ["Automated workflow", w.automation],
                ["Human responsibility", w.humanResponsibility],
                ["Standard operating procedure", w.sop],
                ["Exception / escalation", w.exceptionHandling],
              ]}
            />
          </div>
        ))}
        <Fields
          items={[
            ["Operator profile & hiring", p.operations.operatorProfile],
            [
              "Handover checklist",
              <Bullets key="handover" items={p.operations.handoverChecklist} />,
            ],
            ["Monitoring & oversight", p.operations.monitoring],
            ["Dependencies", p.operations.vendorDependencies],
          ]}
        />
      </Section>
      <Section title="90-day execution roadmap" open>
        {p.roadmap.map((r) => (
          <div key={r.phase} className="rounded-xl border border-white/10 p-4">
            <h4 className="mb-3 font-semibold text-[#C6FF32]">
              {phaseNames[r.phase] || r.phase}
            </h4>
            <Fields
              items={[
                ["Actions", r.actions],
                ["Deliverable", r.deliverable],
                ["Responsible owner", r.owner],
                ["Success gate", r.successGate],
                ["Stop gate", r.stopGate],
              ]}
            />
          </div>
        ))}
      </Section>
      <Section title="Risks & verification">
        {p.risks.map((r, i) => (
          <div key={i} className="rounded-xl border border-white/10 p-4">
            <h4 className="mb-3 font-semibold text-white">{r.risk}</h4>
            <Fields
              items={[
                ["Mitigation", r.mitigation],
                ["How to verify", r.verification],
              ]}
            />
          </div>
        ))}
      </Section>
      <Section title="Recommendation & proceed / reject criteria" open>
        <Field label="Recommendation">{p.decision.recommendation}</Field>
        <Field label="First validation experiment">
          {p.decision.firstExperiment}
        </Field>
        <Fields
          items={[
            [
              "Validation questions",
              <Bullets
                key="questions"
                items={p.decision.validationQuestions}
              />,
            ],
            [
              "Proceed if",
              <Bullets key="proceed" items={p.decision.proceedCriteria} />,
            ],
            [
              "Reject if",
              <Bullets key="reject" items={p.decision.rejectCriteria} />,
            ],
            ["Next action", p.decision.nextAction],
          ]}
        />
      </Section>
      <Section title={`Research sources (${idea.sources.length})`}>
        <p className="text-zinc-400">
          Links were returned by the live research provider. The notes are
          research summaries, not verbatim source quotations. Check the original
          pages before committing resources.
        </p>
        {idea.sources.map((s) => (
          <div key={s.id} className="rounded-xl border border-white/10 p-4">
            <a
              href={s.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-2 font-medium text-[#C6FF32] hover:underline"
            >
              <span>
                {s.id} · {s.title}
              </span>
              <ExternalLink className="mt-0.5 size-4 shrink-0" />
            </a>
            <p className="mt-1 break-all text-xs text-zinc-400">{s.url}</p>
            <p className="mt-2 whitespace-pre-line text-sm text-zinc-300">
              {s.excerpt}
            </p>
            <span className="mt-2 block text-xs text-zinc-500">
              Retrieved{" "}
              {new Date(s.retrievedAt).toLocaleDateString("en-IN", {
                timeZone: "Asia/Kolkata",
              })}
            </span>
          </div>
        ))}
      </Section>
      <p className="px-1 text-xs text-zinc-500">
        Research constraints at generation:{" "}
        {money(idea.settingsSnapshot.launchBudgetInr)} launch budget ·{" "}
        {idea.settingsSnapshot.founderSetupHours} setup hours ·{" "}
        {idea.settingsSnapshot.founderHoursPerWeek} hours/week ·{" "}
        {idea.settingsSnapshot.market} market.
      </p>
    </div>
  );
}
function Preferences({
  value,
  setValue,
  onSave,
  busy,
  environmentAllowed,
  running,
}: {
  value: OpportunitySettings;
  setValue: (v: OpportunitySettings) => void;
  onSave: () => void;
  busy: boolean;
  environmentAllowed: boolean;
  running: boolean;
}) {
  return (
    <Section title="Research preferences">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          onSave();
        }}
      >
        <label className="flex items-center justify-between gap-4">
          <span>
            <span className="block font-semibold text-white">
              Daily automatic research
            </span>
            <span className="text-xs text-zinc-400">
              08:30 IST, only if no unresolved idea.
            </span>
          </span>
          <input
            type="checkbox"
            checked={value.autoResearch}
            onChange={(e) =>
              setValue({ ...value, autoResearch: e.target.checked })
            }
            className="size-5 accent-[#C6FF32]"
          />
        </label>
        {!environmentAllowed && (
          <p className="text-amber-200">
            Scheduled automation is paused by backend configuration.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1.5">
            <span className="block text-zinc-300">
              Maximum launch + validation budget (₹)
            </span>
            <input
              required
              type="number"
              min={5000}
              max={10000000}
              step={1}
              className={input}
              value={value.launchBudgetInr}
              onChange={(e) =>
                setValue({ ...value, launchBudgetInr: Number(e.target.value) })
              }
            />
          </label>
          <label className="space-y-1.5">
            <span className="block text-zinc-300">
              Maximum founder hours per week
            </span>
            <input
              required
              type="number"
              min={1}
              max={20}
              className={input}
              value={value.founderHoursPerWeek}
              onChange={(e) =>
                setValue({
                  ...value,
                  founderHoursPerWeek: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="space-y-1.5">
            <span className="block text-zinc-300">
              Maximum founder setup hours
            </span>
            <input
              required
              type="number"
              min={5}
              max={300}
              className={input}
              value={value.founderSetupHours}
              onChange={(e) =>
                setValue({
                  ...value,
                  founderSetupHours: Number(e.target.value),
                })
              }
            />
          </label>
          <label className="space-y-1.5">
            <span className="block text-zinc-300">Market</span>
            <select
              className={input}
              value={value.market}
              onChange={(e) =>
                setValue({
                  ...value,
                  market: e.target.value as OpportunitySettings["market"],
                })
              }
            >
              <option value="both">India and global</option>
              <option value="india">India</option>
              <option value="global">Global</option>
            </select>
          </label>
        </div>
        <label className="block space-y-1.5">
          <span className="block text-zinc-300">
            Business preferences and exclusions
          </span>
          <textarea
            rows={4}
            maxLength={800}
            className={input}
            value={value.focus}
            onChange={(e) => setValue({ ...value, focus: e.target.value })}
          />
        </label>
        <button className={secondary} disabled={busy || running}>
          <Settings2 className="size-4" /> Save preferences
        </button>
        <p className="text-xs text-zinc-500">
          Changes apply to the next research run, not the already saved plan.
        </p>
      </form>
    </Section>
  );
}

export default function OpportunityStudio() {
  const [overview, setOverview] = useState<OpportunityOverview | null>(null);
  const [settings, setSettings] = useState<OpportunitySettings | null>(null);
  const [error, setError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [historyIdea, setHistoryIdea] = useState<OpportunityIdea | null>(null);
  const [decision, setDecision] = useState<"proceed" | "rejected" | null>(null);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const sequence = useRef(0);
  const action = useRef(false);
  const load = useCallback(async () => {
    if (action.current) return;
    const id = ++sequence.current;
    try {
      const data = await request<OpportunityOverview>();
      if (id !== sequence.current) return;
      setOverview(data);
      setSettings((s) => s ?? data.settings);
      if (data.run?.status === "failed" || data.run?.status === "completed") {
        setNotice((message) =>
          message.startsWith("Research started.") ||
          message.startsWith("Explanation started.")
            ? ""
            : message,
        );
      }
      setLoadError("");
    } catch (e) {
      if (id === sequence.current)
        setLoadError(
          e instanceof Error ? e.message : "Unable to load Opportunity Studio.",
        );
    } finally {
      if (id === sequence.current) setLoading(false);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  const running = overview?.run?.status === "running";
  useEffect(() => {
    const timer = window.setInterval(() => void load(), running ? 3000 : 30000);
    return () => window.clearInterval(timer);
  }, [load, running]);
  const mutate = async (fn: () => Promise<void>) => {
    if (action.current) return;
    action.current = true;
    ++sequence.current;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed.");
    } finally {
      action.current = false;
      setBusy(false);
      void load();
    }
  };
  const start = () =>
    void mutate(async () => {
      await request("/research", { method: "POST" });
      setHistoryIdea(null);
      setNotice(
        "Research started. The complete plan will appear here when it passes validation.",
      );
    });
  const expand = () =>
    void mutate(async () => {
      if (!overview?.current) return;
      await request(`/ideas/${overview.current.id}/explanation`, {
        method: "POST",
      });
      setNotice(
        "Explanation started. The current idea and its original research are preserved.",
      );
    });
  const save = () =>
    void mutate(async () => {
      if (!settings) return;
      const response = await request<OpportunityOverview>("/settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      setOverview(response);
      setSettings(response.settings);
      setNotice("Research preferences saved.");
    });
  const decide = () =>
    void mutate(async () => {
      if (!overview?.current || !decision) return;
      const response = await request<OpportunityOverview>(
        `/ideas/${overview.current.id}/decision`,
        { method: "POST", body: JSON.stringify({ decision, note }) },
      );
      setOverview(response);
      setNotice(
        decision === "proceed"
          ? "Idea marked Proceed. New research remains paused."
          : "Idea rejected and retained. Research can resume when eligible.",
      );
      setDecision(null);
      setNote("");
    });
  const showHistory = (id: string) =>
    void mutate(async () => {
      setHistoryIdea(await request<OpportunityIdea>(`/history/${id}`));
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  const current = overview?.current;
  const idea = historyIdea ?? current;
  return (
    <main className="min-h-screen space-y-5 bg-[#030608] px-3 pb-12 pt-4 text-white sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-medium text-[#C6FF32]">
            <FlaskConical className="size-5" /> HSAKAA
          </div>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Opportunity Studio
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-zinc-400">
            Discover businesses you can automate or hand over while running
            8lete and Frayto. One researched idea at a time; you decide whether
            to pursue it.
          </p>
        </div>
        <button
          disabled={!overview?.canResearch || busy || running}
          className={primary}
          onClick={start}
        >
          {running ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Search className="size-4" />
          )}
          {running
            ? overview?.run?.kind === "explanation"
              ? "Expanding current plan…"
              : `Researching ${overview?.run?.round ?? 1}/${overview?.run?.maxRounds ?? 1}`
            : current?.status === "rejected"
              ? "Research next idea"
              : overview?.run?.status === "failed"
                ? "Retry research"
                : "Research now"}
        </button>
      </header>
      {(error || loadError) && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200"
        >
          {error || loadError}{" "}
          <button
            className="ml-2 underline"
            onClick={() => {
              setError("");
              void load();
            }}
          >
            Refresh
          </button>
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-xl border border-[#C6FF32]/20 bg-[#C6FF32]/5 p-3 text-sm text-[#C6FF32]"
        >
          {notice}
        </div>
      )}
      {loading && !overview ? (
        <div className={panel + " flex items-center gap-3 p-6 text-zinc-400"}>
          <Loader2 className="size-5 animate-spin" /> Loading Opportunity
          Studio…
        </div>
      ) : null}
      {overview && (
        <>
          <div
            className={
              panel + " flex flex-wrap items-center justify-between gap-3 p-4"
            }
          >
            <div className="flex items-start gap-3">
              <Clock3 className="mt-0.5 size-5 shrink-0 text-[#C6FF32]" />
              <div>
                <p className="text-sm font-semibold">
                  {overview.autoResearchEnabled
                    ? "Automatic research on · " + overview.scheduledTime
                    : "Automatic research paused"}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  {running
                    ? overview.run?.stage === "planning"
                      ? overview.run.kind === "explanation"
                        ? "Expanding the current idea with problem, solution and worked examples…"
                        : overview.run.planSection === "explanation"
                          ? "Part 3 of 3 · Problem, solution walkthrough, examples and practical launch plan…"
                          : overview.run.planSection === "execution"
                            ? "Part 2 of 3 · Operations, roadmap, North Star and risk checks…"
                            : "Part 1 of 3 · Market evidence, competition, product and economics…"
                      : overview.run?.stage === "validation"
                        ? "Checking evidence, founder constraints and rejected ideas…"
                        : "Searching public market and competitor evidence…"
                    : overview.blockedReason ||
                      "Ready to research. " +
                        (overview.scheduledBlockedReason ||
                          "Daily research checks for an empty or rejected queue.")}
                </p>
                {running && overview.run?.lane && (
                  <p className="mt-2 text-xs font-medium text-[#C6FF32]">
                    Candidate round {overview.run.round ?? 1}/
                    {overview.run.maxRounds ?? 2}: {overview.run.lane}
                  </p>
                )}
              </div>
            </div>
            <div className="text-right text-xs text-zinc-400">
              <div>
                {overview.attemptsToday}/{overview.manualAttemptLimit ?? 2} runs
                today (IST)
              </div>
              {overview.researchModel && overview.planModel && (
                <div className="mt-1 break-all">
                  Research: {overview.researchModel} · Plan:{" "}
                  {overview.planModel}
                </div>
              )}
            </div>
          </div>
          {overview.run?.error && (
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-100">
              <p role="alert" className="font-medium">
                {overview.run.error}
              </p>
              {overview.run.failure && (
                <dl className="mt-3 grid gap-x-4 gap-y-2 text-xs text-amber-100/80 sm:grid-cols-2">
                  <div>
                    <dt className="text-zinc-400">Failed stage</dt>
                    <dd>{overview.run.failure.stage}</dd>
                  </div>
                  <div>
                    <dt className="text-zinc-400">Diagnostic code</dt>
                    <dd className="break-all">{overview.run.failure.code}</dd>
                  </div>
                  {overview.run.failure.model && (
                    <div>
                      <dt className="text-zinc-400">Model</dt>
                      <dd className="break-all">
                        {overview.run.failure.model}
                      </dd>
                    </div>
                  )}
                  {overview.run.failure.status && (
                    <div>
                      <dt className="text-zinc-400">Provider status</dt>
                      <dd>HTTP {overview.run.failure.status}</dd>
                    </div>
                  )}
                  {overview.run.failure.providerCode && (
                    <div>
                      <dt className="text-zinc-400">Provider code</dt>
                      <dd className="break-all">
                        {overview.run.failure.providerCode}
                      </dd>
                    </div>
                  )}
                  {overview.run.failure.requestId && (
                    <div>
                      <dt className="text-zinc-400">Request ID</dt>
                      <dd className="break-all">
                        {overview.run.failure.requestId}
                      </dd>
                    </div>
                  )}
                  {overview.run.failure.responseId && (
                    <div>
                      <dt className="text-zinc-400">Response ID</dt>
                      <dd className="break-all">
                        {overview.run.failure.responseId}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-zinc-400">Run ID</dt>
                    <dd className="break-all">{overview.run.id}</dd>
                  </div>
                </dl>
              )}
              {(overview.manualAttemptLimit ?? 2) > 2 &&
                overview.attemptsToday ===
                  (overview.manualAttemptLimit ?? 2) - 1 &&
                overview.canResearch && (
                  <p className="mt-3 text-xs text-amber-100/80">
                    One recovery attempt is available after the research fix.
                  </p>
                )}
            </div>
          )}
          {!!overview.run?.screenings?.length && (
            <div className={panel + " space-y-3 p-4"}>
              <h2 className="text-sm font-semibold">
                Research screening results
              </h2>
              <p className="text-xs text-zinc-400">
                Rejected research candidates are not business proposals and do
                not occupy your decision queue.
                {running ? " The next candidate is being investigated." : ""}
              </p>
              {overview.run.screenings.map((screening) => (
                <div
                  key={screening.round}
                  className="rounded-lg border border-zinc-800 bg-black/20 p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-medium text-zinc-200">
                      Round {screening.round} · {screening.lane}
                    </p>
                    <span className="text-xs text-amber-200">
                      Screened out · {screening.stage}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-zinc-300">
                    {screening.reason}
                  </p>
                  {screening.detail && (
                    <p className="mt-1 break-words text-xs leading-relaxed text-zinc-400">
                      Planner explanation: {screening.detail}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
          {historyIdea && (
            <button className={secondary} onClick={() => setHistoryIdea(null)}>
              <ArrowLeft className="size-4" /> Back to current idea
            </button>
          )}
          {idea ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-sm font-semibold text-zinc-300">
                  {historyIdea ? "Archived research" : "Current opportunity"} ·{" "}
                  <span
                    className={
                      idea.status === "rejected"
                        ? "text-rose-300"
                        : "text-[#C6FF32]"
                    }
                  >
                    {decisionLabel(idea.status)}
                  </span>
                </span>
                {idea.decisionNote && (
                  <p className="max-w-lg text-xs text-zinc-400">
                    Decision note: {idea.decisionNote}
                  </p>
                )}
              </div>
              {!historyIdea && current?.status !== "rejected" && (
                <div className={panel + " p-5"}>
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-semibold">
                        {current?.status === "proceed"
                          ? "You chose to proceed"
                          : "Your decision is required"}
                      </h2>
                      <p className="mt-1 text-sm text-zinc-400">
                        Research stays paused until this idea is rejected.
                        Proceed means validate, not authorize spending or
                        launch.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {current?.status === "pending" && (
                        <button
                          className={primary}
                          disabled={busy || running}
                          onClick={() => {
                            setDecision("proceed");
                            setNote("");
                          }}
                        >
                          <CheckCircle2 className="size-4" /> Proceed
                        </button>
                      )}
                      <button
                        className={secondary + " text-rose-200"}
                        disabled={busy || running}
                        onClick={() => {
                          setDecision("rejected");
                          setNote("");
                        }}
                      >
                        Reject idea
                      </button>
                    </div>
                  </div>
                  {decision && (
                    <form
                      className="mt-4 space-y-3 border-t border-white/10 pt-4"
                      onSubmit={(e) => {
                        e.preventDefault();
                        decide();
                      }}
                    >
                      <label className="block text-sm">
                        <span className="mb-2 block">
                          {decision === "rejected"
                            ? "Why is this not a fit? Your reason helps future research."
                            : "Optional validation note"}
                        </span>
                        <textarea
                          className={input}
                          required={decision === "rejected"}
                          maxLength={600}
                          rows={3}
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder={
                            decision === "rejected"
                              ? "e.g. Too much customer support or insufficient differentiation"
                              : "What you want to validate first"
                          }
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className={
                            decision === "proceed" ? primary : secondary
                          }
                          disabled={
                            busy ||
                            running ||
                            (decision === "rejected" && !note.trim())
                          }
                        >
                          Confirm{" "}
                          {decision === "proceed" ? "proceed" : "rejection"}
                        </button>
                        <button
                          type="button"
                          className={secondary}
                          onClick={() => setDecision(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
              {!idea.explanation &&
                !historyIdea &&
                current?.status !== "rejected" && (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-lime-300/25 bg-lime-300/5 p-4 sm:p-5">
                    <div className="max-w-2xl">
                      <h3 className="font-semibold text-[#C6FF32]">
                        Understand this business in detail
                      </h3>
                      <p className="mt-1 text-sm text-zinc-300">
                        This saved idea uses the older report format. Expand its
                        problem, solution, three worked examples and practical
                        launch plan without rejecting it or changing its
                        research.
                      </p>
                      {!running &&
                        overview.canExplain === false &&
                        overview.explainBlockedReason && (
                          <p className="mt-2 text-xs text-amber-200">
                            {overview.explainBlockedReason}
                          </p>
                        )}
                    </div>
                    <button
                      className={primary}
                      disabled={
                        busy || running || overview.canExplain === false
                      }
                      onClick={expand}
                    >
                      {running && overview.run?.kind === "explanation" ? (
                        <>
                          <Loader2 className="size-4 animate-spin" />
                          Expanding…
                        </>
                      ) : (
                        <>
                          Expand business plan <ArrowRight className="size-4" />
                        </>
                      )}
                    </button>
                  </div>
                )}
              <Report idea={idea} />
            </>
          ) : (
            <div className={panel + " px-5 py-12 text-center"}>
              <Search className="mx-auto size-9 text-[#C6FF32]" />
              <h2 className="mt-4 text-xl font-semibold">
                {running
                  ? "Researching your first opportunity"
                  : "Your first opportunity is waiting to be researched"}
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-zinc-400">
                A clear customer problem, concrete solution, worked examples,
                market evidence, unit economics, automation workflows and an
                actionable 90-day plan will appear here.
              </p>
            </div>
          )}
          {settings && (
            <Preferences
              value={settings}
              setValue={setSettings}
              onSave={save}
              busy={busy}
              environmentAllowed={overview.environmentAutomationAllowed}
              running={!!running}
            />
          )}
          <Section
            title={`Rejected ideas archive (${overview.history.length})`}
            open={overview.history.length > 0}
          >
            {!overview.history.length ? (
              <p className="text-zinc-400">
                Rejected ideas will remain available here once the next idea is
                published.
              </p>
            ) : (
              overview.history.map((h) => (
                <button
                  key={h.id}
                  disabled={busy}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 p-4 text-left hover:bg-white/5"
                  onClick={() => showHistory(h.id)}
                >
                  <div>
                    <div className="text-xs text-zinc-400">
                      {h.researchDate} · {h.category}
                    </div>
                    <div className="mt-1 font-semibold text-white">
                      {h.title}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-zinc-400">
                      {h.oneLiner}
                    </p>
                    {h.decisionNote && (
                      <p className="mt-1 text-xs text-rose-200">
                        Rejected: {h.decisionNote}
                      </p>
                    )}
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-zinc-400" />
                </button>
              ))
            )}
          </Section>
        </>
      )}
    </main>
  );
}
