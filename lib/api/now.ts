import { getAdminBackendHeaders } from "@/lib/api/admin-backend-headers";

import type {
  NowActivityType,
  NowAvailability,
  NowCompanyReference,
  NowHealthReference,
  NowMood,
  NowReadingReference,
  NowSource,
  NowStatus,
  NowVisibility,
} from "@/types/now";

const API_BASE =
  process.env.BACKEND_API_URL ??
  "http://localhost:4000/api/v1";

const ADMIN_API_BASE =
  "/api/admin/backend";

export type CreateNowStatusPayload = {
  activityType: NowActivityType;

  activity: string;

  headline?: string;

  description?: string;

  currentFocus?: string;

  availability?: NowAvailability;

  mood?: NowMood;

  energyScore?: number;

  focusScore?: number;

  locationName?: string;

  locationType?: string;

  building?: NowCompanyReference;

  reading?: NowReadingReference;

  thinking?: string;

  writing?: string;

  health?: NowHealthReference;

  tags?: string[];

  visibility?: NowVisibility;

  showLocation?: boolean;

  showAvailability?: boolean;

  showMood?: boolean;

  showHealth?: boolean;

  startedAt?: string;

  expiresAt?: string;

  source?: NowSource;

  sourceExternalId?: string;

  metadata?: Record<
    string,
    unknown
  >;

  isArchived?: boolean;

  isActive?: boolean;
};

async function parseError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    if (typeof body?.message === "string") return body.message;
    if (Array.isArray(body?.message)) return body.message.join(", ");
    if (typeof body?.error === "string") return body.error;
  } catch {
    // A proxy/backend may send HTML or no body on failure.
  }
  return `Now API request failed (HTTP ${response.status}).`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Nest can return HTTP 200 with an empty body for a null current status. */
async function parseNowResponse(response: Response, allowEmpty: true): Promise<NowStatus | null>;
async function parseNowResponse(response: Response, allowEmpty: false): Promise<NowStatus>;
async function parseNowResponse(response: Response, allowEmpty: boolean): Promise<NowStatus | null> {
  const text = await response.text();
  const noStatus = () => {
    if (allowEmpty) return null;
    throw new Error("The Now API returned no saved status. Refresh the page before retrying to avoid creating it twice.");
  };
  if (!text.trim()) return noStatus();
  let payload: unknown;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(`Now API returned invalid JSON (HTTP ${response.status}). ${allowEmpty ? "Check the backend connection." : "The update may have succeeded; refresh before retrying."}`);
  }
  const status = isRecord(payload) && "data" in payload ? payload.data : payload;
  if (status === null) return noStatus();
  if (!isRecord(status) || typeof status._id !== "string" || !status._id.trim() ||
      typeof status.activity !== "string" || typeof status.activityType !== "string") {
    throw new Error(`Now API returned an incomplete status (HTTP ${response.status}). ${allowEmpty ? "Check that the frontend and backend use matching versions." : "The update may have succeeded; refresh before retrying."}`);
  }
  // A legacy document without a tags array must still be editable.
  return { ...status, tags: Array.isArray(status.tags) ? status.tags.filter((tag): tag is string => typeof tag === "string") : [] } as unknown as NowStatus;
}

export async function getNowStatus(): Promise<NowStatus | null> {
  const response = await fetch(`${API_BASE}/now/current`, {
    method: "GET",
    cache: "no-store",
    headers: getAdminBackendHeaders(),
  });
  if (response.status === 404 || response.status === 204) return null;
  if (!response.ok) throw new Error(await parseError(response));
  return parseNowResponse(response, true);
}

export async function createNowStatus(
  payload: CreateNowStatusPayload,
): Promise<NowStatus> {
  const response =
    await fetch(
      `${ADMIN_API_BASE}/now`,
      {
        method: "POST",

        credentials:
          "include",

        headers: {
          "Content-Type":
            "application/json",
        },

        body: JSON.stringify(
          payload,
        ),
      },
    );

  if (!response.ok) {
    throw new Error(
      await parseError(
        response,
      ),
    );
  }

  return parseNowResponse(response, false);
}

export async function deleteNowStatus(
  statusId: string,
): Promise<void> {
  const response =
    await fetch(
      `${ADMIN_API_BASE}/now/${encodeURIComponent(
        statusId,
      )}`,
      {
        method: "DELETE",

        credentials:
          "include",
      },
    );

  if (!response.ok) {
    throw new Error(
      await parseError(
        response,
      ),
    );
  }
}