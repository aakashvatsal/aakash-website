export type SkillAdapter = "chess" | "guitar" | "voice" | "spanish" | "storytelling" | "custom";
export type SkillSource = "recording_measured" | "answer_key" | "ai_review" | "owner_reported" | "chess_com";
export type SkillHobby = { id: string; name: string; goal: string; status: string; archived: boolean; active: boolean; adapter: SkillAdapter };
export type SkillFinding = { label: string; score?: number; outOf?: number; evidence: string; improvement: string };
export type SkillAssessment = {
  _id: string; benchmarkKey: string; benchmarkLabel: string; protocol: string; source: SkillSource;
  customConfig?: {name:string;protocol:string;unit:string;direction:"higher"|"lower";target:number};
  score: number; assessedAt: string; limitation: string; nextPractice: string;
  metrics: {label: string; value: number; unit: string}[];
  findings: SkillFinding[];
};
export type AssessmentCycle = { ready: boolean; required: number; completed: number; remaining: number; change?:number|null; cycleId?: string; latest: {id:string; benchmarkKey:string; benchmarkLabel:string; score:number; source: SkillSource; assessedAt:string} | null };
export type SkillDetail = Omit<SkillHobby, "active"> & {
  overallScore: null; ratingPolicy: string; cycle: AssessmentCycle; spanish: {level:number;label:string;previousLevel:string|null;form:number}|null;
  benchmarks: { benchmarkKey: string; benchmarkLabel: string; source: SkillSource; score: number; assessedAt: string; previousScore: number | null; change: number | null }[];
  history: SkillAssessment[];
  pitchNotes: string[];
  quiz: {id:string; prompt:string; choices:string[]; topic:string}[];
  storyCriteria: {id:string; label:string; anchor:string}[];
};
export type SkillAction = { status: "assessed" | "already_assessed"; assessment: SkillAssessment };
