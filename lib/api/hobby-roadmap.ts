import type { Roadmap, RoadmapGoal, RoadmapItem, ResetPreview, ResetResult } from "@/types/hobby-roadmap";
async function request<T>(path = "", init: RequestInit = {}): Promise<T> {
  const response = await fetch("/api/admin/backend/hsakaa/private/hobby-roadmap" + path, {
    ...init, cache: "no-store", credentials: "include", headers: { "Content-Type": "application/json", ...init.headers },
  });
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) throw new Error(Array.isArray(body?.message) ? body.message.join(", ") : body?.message || "Unable to load hobby roadmap. Check backend deployment (" + response.status + ").");
  return body as T;
}
export const getRoadmap = () => request<Roadmap>();
export const saveRoadmapGoal = (id: string, goal: RoadmapGoal) => request<RoadmapItem>("/" + encodeURIComponent(id) + "/goal", { method: "PUT", body: JSON.stringify(goal) });
export const getResetPreview = () => request<ResetPreview>("/reset-preview");
export const resetHobbyProgress = (confirmation: string) => request<ResetResult>("/reset", { method: "POST", body: JSON.stringify({ confirmation }) });
