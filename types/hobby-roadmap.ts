import type { AssessmentCycle } from "./skill-intelligence";
import type { HobbyPracticeSession } from "./hobbies";
export type RoadmapEvidence = { key: string; label: string; value: number; source: string; measuredAt?: string; limitation: string };
export type RoadmapItem = {
  id: string; name: string; adapter: string; status: string; canPractice: boolean;
  goal: string; deadline: string; benchmarkKey: string; target: number | null;
  options: (Omit<RoadmapEvidence, "value"> & { value: number | null })[]; evidence: RoadmapEvidence | null; baseline: number | null; baselineAt: string | null;
  timeline: { daysLeft: number | null; gap: number | null; status: string; plannedToday: number | null; progress: number | null; requiredPerWeek: number | null; checkpoints: { date: string; value: number }[] };
  weeklyMinutes: number; weeklySessions: number; minutesThisWeek: number; sessionsThisWeek: number;
  next: { focus: string; reason: string; minutes: number; steps: { task: string; minutes: number }[]; assessment: boolean };
  resetAt: string | null;
  assessmentCycle: AssessmentCycle;
};
export type Roadmap = { items: RoadmapItem[]; recommendedId: string | null; activeSession: HobbyPracticeSession | null; generatedAt: string };
export type RoadmapGoal = { goal: string; deadline: string; benchmarkKey?: string; target?: number; weeklyMinutes: number; weeklySessions: number };
export type ResetPreview = { hobbies: number; sessions: number; reviews: number; skillAssessments: number; generatedTasks: number; hobbyNowRecords: number; activeSessions: number; chessHistoryKept: boolean };
export type ResetResult = { hobbiesKept: number; sessionsDeleted: number; reviewsDeleted: number; assessmentsDeleted: number; tasksDeleted: number; hobbyNowDeleted: number; chessHistoryKept: boolean; resetAt: string };
