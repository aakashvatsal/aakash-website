import type { ChessAction, ChessDashboard } from "@/types/chess-intelligence";

async function request<T>(path: string, method = "GET", body?:unknown): Promise<T> {
  const response = await fetch("/api/admin/backend/hsakaa/private/chess/" + path, {
    method, cache: "no-store", credentials: "include", headers: { Accept: "application/json", ...(body?{"Content-Type":"application/json"}:{}) }, body:body?JSON.stringify(body):undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.message || "Unable to reach Chess Intelligence.");
  return data as T;
}
export const getChessDashboard = () => request<ChessDashboard>("dashboard");
export const syncChess = () => request<ChessAction>("sync", "POST");
export const analyzeChess = () => request<ChessAction>("analyze-next", "POST");

export const analyzeChessGame = (url:string) => request<ChessAction>("analyze-game","POST",{url});
