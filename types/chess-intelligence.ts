export type ResultStats = { total: number; wins: number; draws: number; losses: number; score: number | null };
export type ChessLineStep = {san:string; fen:string; from:string; to:string; description:string};
export type CriticalPosition = {
  move: number; phase: string; played: string; alternative: string; fen: string; lossCp: number;
  url: string; color: "white" | "black"; opponent: string;
  bestEval?:number; playedEval?:number; bestLine?:ChessLineStep[]; playedLine?:ChessLineStep[]; explanation?:string; lesson?:string;
};
export type ChessDashboard = {
  username: string; targetRapid: number; autoSyncEnabled: boolean; importedGames: number; pendingReviews: number;
  ratings: Record<string, { rating: number; date?: number; best?: number }>;
  syncedAt: string | null; retryAt: string | null; nextSyncAllowedAt: string | null; state: string;
  error: string | null; analysisError: string | null; engineEnabled: boolean;
  overall: ResultStats; white: ResultStats; black: ResultStats;
  openingStats: (ResultStats & { name: string })[];
  reviewedGames: number; phases: { phase: string; count: number }[];
  trend: { date: string; rating: number; url: string }[];
  advice: { title: string; reason: string; exercise: string }[];
  plan: { minutes: number; task: string }[];
  criticalPositions: CriticalPosition[];
  recent: {
    url: string; endedAt: string; color: "white" | "black"; opponent: string; rating?: number;
    opponentRating?: number; timeClass: string; rated: boolean; result: "win" | "draw" | "loss";
    outcome: string; opening?: string; analyzedAt?: string; analysisFailure?: string;
    analysis?: { version?:number; reviewedMoves: number; meanLossCp: number; mistakes: number; blunders: number; positions: Omit<CriticalPosition,"url"|"color"|"opponent">[] };
  }[];
};
export type ChessAction = {
  status: "success" | "partial" | "error" | "skipped"; reason?: string;
  processed?: number; created?: number; updated?: number; dashboard: ChessDashboard;
};
