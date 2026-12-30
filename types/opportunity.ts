export type OpportunitySettings = {
  autoResearch: boolean;
  launchBudgetInr: number;
  founderHoursPerWeek: number;
  founderSetupHours: number;
  market: "india" | "global" | "both";
  focus: string;
};
export type ResearchSource = {
  id: string;
  title: string;
  url: string;
  excerpt: string;
  retrievedAt: string;
};
export type OpportunityPlan = {
  title: string;
  conceptKey: string;
  category: string;
  oneLiner: string;
  executiveCase: {
    problem: string;
    buyer: string;
    solution: string;
    whyNow: string;
    founderFit: string;
    geography: string;
    businessModel: string;
    whyThisOverAlternatives: string;
  };
  demandSignals: {
    finding: string;
    implication: string;
    sourceIds: string[];
  }[];
  competitors: {
    name: string;
    type: "direct" | "indirect";
    offer: string;
    pricing: string;
    strength: string;
    gapHypothesis: string;
    sourceIds: string[];
  }[];
  differentiation: {
    advantage: string;
    customerBenefit: string;
    howToBuild: string;
    validation: string;
  }[];
  marketSizing: {
    beachhead: string;
    bottomUpMethod: string;
    assumptions: string;
    limitations: string;
  };
  product: {
    mvp: string;
    userJourney: string;
    architecture: string;
    notInMvp: string;
    defensibility: string;
  };
  goToMarket: {
    positioning: string;
    channels: { channel: string; experiment: string; successGate: string }[];
    salesProcess: string;
    retention: string;
  };
  economics: {
    validationBudgetInr: number;
    setupBudgetInr: number;
    avgMonthlyRevenuePerCustomerInr: number;
    variableCostPerCustomerInr: number;
    fixedMonthlyInr: number;
    operatorMonthlyInr: number;
    lowCustomers: number;
    baseCustomers: number;
    highCustomers: number;
    assumptions: string;
    cashFlowRisks: string;
  };
  operations: {
    mode: "automation_first" | "operator_run";
    ownerSetupHours: number;
    ownerHoursPerWeek: number;
    operatorHoursPerWeek: number;
    coverageExplanation: string;
    workflows: {
      process: string;
      automation: string;
      humanResponsibility: string;
      sop: string;
      exceptionHandling: string;
    }[];
    operatorProfile: string;
    handoverChecklist: string[];
    monitoring: string;
    vendorDependencies: string;
  };
  roadmap: {
    phase: string;
    actions: string;
    deliverable: string;
    owner: string;
    successGate: string;
    stopGate: string;
  }[];
  northStar: {
    metric: string;
    definition: string;
    formula: string;
    measurementSource: string;
    frequency: string;
    day30Target: string;
    day90Target: string;
    guardrails: string[];
  };
  risks: { risk: string; mitigation: string; verification: string }[];
  decision: {
    recommendation: string;
    firstExperiment: string;
    validationQuestions: string[];
    proceedCriteria: string[];
    rejectCriteria: string[];
    nextAction: string;
  };
};
export type Scenario = {
  label: "conservative" | "base" | "upside";
  customers: number;
  revenueInr: number;
  variableCostInr: number;
  fixedCostInr: number;
  estimatedOperatingProfitInr: number;
};
export type OpportunityEconomics = {
  upfrontBudgetInr: number;
  monthlyFixedInr: number;
  contributionPerCustomerInr: number;
  breakEvenCustomers: number;
  scenarios: Scenario[];
};
export type OpportunityIdea = {
  id: string;
  status: "pending" | "proceed" | "rejected";
  researchDate: string;
  createdAt: string;
  plan: OpportunityPlan;
  sources: ResearchSource[];
  economics: OpportunityEconomics;
  settingsSnapshot: OpportunitySettings;
  fingerprint: string;
  titleKey: string;
  decisionNote?: string;
  decidedAt?: string;
};

export type OpportunityFailure = {
  stage: "preparation" | "research" | "planning" | "validation" | "saving";
  code: string;
  message: string;
  retryable: boolean;
  model?: string;
  status?: number;
  requestId?: string;
  responseId?: string;
  providerCode?: string;
  parameter?: string;
};
export type OpportunityScreening = {
  round: number;
  lane: string;
  stage: "research" | "validation";
  reason: string;
  detail?: string;
};
export type OpportunityRun = {
  planningVersion?:number;
  planSection?:"market"|"execution";
  id: string;
  day: string;
  status: "running" | "completed" | "failed" | "interrupted";
  stage: "research" | "planning" | "validation" | "completed" | "failed";
  round?: number;
  maxRounds?: number;
  lane?: string;
  screenings?: OpportunityScreening[];
  startedAt: string;
  expiresAt: string;
  finishedAt?: string;
  error?: string;
  failure?: OpportunityFailure;
  ideaId?: string;
  trigger: "scheduled" | "manual";
};
export type OpportunityHistoryItem = {
  id: string;
  status: OpportunityIdea["status"];
  researchDate: string;
  createdAt: string;
  decisionNote?: string;
  decidedAt?: string;
  title: string;
  category: string;
  oneLiner: string;
  mode?: OpportunityPlan["operations"]["mode"];
};
export type OpportunityOverview = {
  settings: OpportunitySettings;
  current: OpportunityIdea | null;
  run: OpportunityRun | null;
  history: OpportunityHistoryItem[];
  today: string;
  attemptsToday: number;
  manualAttemptLimit?: number;
  researchModel?: string;
  planModel?: string;
  scheduledTime: string;
  environmentAutomationAllowed: boolean;
  autoResearchEnabled: boolean;
  canResearch: boolean;
  blockedReason: string;
  scheduledBlockedReason: string;
};
