import type { SkillAction, SkillDetail, SkillHobby } from "@/types/skill-intelligence";

async function request<T>(path = "", body?: unknown): Promise<T> {
  const response = await fetch("/api/admin/backend/hsakaa/private/skills" + path, {
    method: body === undefined ? "GET" : "POST", cache: "no-store", credentials: "include",
    headers: { Accept: "application/json", ...(body !== undefined && !(body instanceof FormData) ? {"Content-Type":"application/json"} : {}) },
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(Array.isArray(data?.message) ? data.message.join(", ") : data?.message || "Unable to reach Skill Intelligence.");
  return data as T;
}
export const listSkills = () => request<SkillHobby[]>();
export const getSkill = (id: string) => request<SkillDetail>("/" + encodeURIComponent(id));
export const assessSkill = (id: string, kind: "pitch"|"spanish"|"story"|"benchmark"|"chess-checkpoint", body: unknown) => request<SkillAction>("/" + encodeURIComponent(id) + "/" + kind, body);
