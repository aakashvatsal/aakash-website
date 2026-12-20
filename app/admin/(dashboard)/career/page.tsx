"use client";
import { useCallback, useEffect, useRef, useState } from "react";
const root = "/api/admin/backend/hsakaa/private/career";
type CareerSource = "jsearch" | "himalayas" | "jooble";
type CareerProfile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  zip: string;
  facts: string[];
  verifiedAt?: string;
};
type CareerOpportunity = {
  _id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  eligible: boolean;
  score: number;
  salary: string;
  geography: string;
  reason: string;
  description: string;
  url: string;
  source: CareerSource;
};
type CareerApplication = {
  _id: string;
  jobId: string;
  title: string;
  company: string;
  state: string;
  score: number;
  reason: string;
  url: string;
  source: CareerSource;
  cv: string;
  coverLetter: string;
  pdfAvailable: boolean;
  providerId?: string;
  providerStatus?: string;
};
type ProviderResult =
  | { provider: CareerSource; ok: true; saved: number; returned?: number }
  | { provider: CareerSource; ok: false; error: string };
type DiscoveryRun = {
  _id: string;
  query: string;
  state: string;
  createdAt: string;
  providers?: ProviderResult[];
};
type CareerSettings = {
  target: number;
  hours: number;
  rate: number;
  globalEnabled: boolean;
  discoveryEnabled: boolean;
  cvEnabled: boolean;
  scheduled: boolean;
  autoCv: boolean;
  generatedPdfSharing: boolean;
  minMatch: number;
  live: boolean;
  keyMode: "live" | "test" | "unknown";
  providers: { name: CareerSource | "tsenta"; configured: boolean }[];
};
type IntegrationResult = {
  provider: CareerSource | "tsenta";
  configured: boolean;
  ok: boolean;
  returned?: number;
  error?: string;
  checkedAt: string;
};
type IntegrationCheck = {
  checkedAt: string;
  state: "checking" | "completed";
  providers: IntegrationResult[];
};
type CareerOverview = {
  integrationCheck?: IntegrationCheck | null;
  profile: CareerProfile | null;
  profileSuggestion?: CareerProfile | null;
  jobs: CareerOpportunity[];
  applications: CareerApplication[];
  runs: DiscoveryRun[];
  settings: CareerSettings;
};
async function api<T = unknown>(path = "", method = "GET", body?: unknown): Promise<T> {
  const r = await fetch(root + path, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const message = data && typeof data === "object" && "message" in data
      ? data.message : undefined;
    throw new Error(
      Array.isArray(message)
        ? message.map(String).join(", ")
        : typeof message === "string" && message
          ? message
          : `Request failed (${r.status})`,
    );
  }
  if (data === null) throw new Error("Invalid or empty Career Studio response");
  return data as T;
}
const inputClass =
  "w-full rounded-lg border border-current/20 bg-transparent p-2 text-sm";
const panel = "rounded-2xl border border-current/15 p-4 space-y-3";
const button =
  "rounded-lg bg-[var(--primary)] text-[#030608] hover:brightness-95 px-3 py-2 text-sm font-medium disabled:opacity-50";
const secondary =
  "rounded-lg border border-current/25 px-3 py-2 text-sm hover:border-[var(--primary)] disabled:opacity-50";
const empty = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  zip: "",
  facts: "",
  verified: false,
};
function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function download(text: string, name: string) {
  downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), name);
}
async function downloadPdf(id: string) {
  const response = await fetch(`${root}/applications/${encodeURIComponent(id)}/resume.pdf`, {
    cache: "no-store",
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(typeof data?.message === "string" ? data.message : `PDF download failed (${response.status})`);
  }
  if (!response.headers.get("content-type")?.includes("application/pdf")) {
    throw new Error("The server did not return a PDF. Refresh and try again.");
  }
  downloadBlob(await response.blob(), "career-tailored-cv.pdf");
}

// Native modal is displayed in the browser's top layer, above the admin
// navigation, and restores focus when closed. Only the review body scrolls.
function DraftReviewDialog({ children, title, error, onClose, closingDisabled }: {
  children: React.ReactNode;
  title: string;
  error: string;
  onClose: () => void;
  closingDisabled: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="career-draft-review-title"
      className="fixed inset-0 m-auto w-[calc(100%_-_1.5rem)] max-w-4xl max-h-[calc(100dvh_-_1.5rem)] overflow-hidden rounded-2xl border border-white/20 bg-[#0b1512] p-0 text-white shadow-2xl backdrop:bg-black/75"
      onCancel={(event) => {
        event.preventDefault();
        if (!closingDisabled) onClose();
      }}
    >
      <div className="flex max-h-[calc(100dvh_-_1.5rem)] min-h-0 flex-col">
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-white/15 p-4 sm:p-5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[var(--primary)]">Application draft</p>
            <h2 id="career-draft-review-title" className="mt-1 max-h-28 overflow-y-auto break-words text-lg font-semibold">{title}</h2>
          </div>
          <button type="button" className={secondary + " shrink-0"} disabled={closingDisabled} onClick={onClose}>Close</button>
        </header>
        {error && <div role="alert" className="mx-4 mt-3 max-h-32 shrink-0 overflow-y-auto rounded-lg border border-red-500/60 p-3 text-sm">{error}</div>}
        <div className="min-h-0 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">
          {children}
        </div>
      </div>
    </dialog>
  );
}
export default function CareerPage() {
  const [data, setData] = useState<CareerOverview | null>(null),
    [profile, setProfile] = useState(empty),
    [tab, setTab] = useState("Overview");
  const [busy, setBusy] = useState(""),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [showAll, setShowAll] = useState(false),
    [review, setReview] = useState<CareerApplication | null>(null),
    [resume, setResume] = useState(""),
    [consent, setConsent] = useState(false),
    [eligible, setEligible] = useState(false);
  const load = useCallback(async () => {
    const d = await api<CareerOverview>();
    setData(d);
    setReview((current) => current
      ? d.applications.find((application) => application._id === current._id) ?? current
      : null);
    return d;
  }, []);
  useEffect(() => {
    let active = true;
    api<CareerOverview>()
      .then((d) => {
        if (!active) return;
        setData(d);
        const initial = d.profile || d.profileSuggestion;
        if (initial)
          setProfile({
            ...empty,
            ...initial,
            facts: (initial.facts || []).join("\n"),
            verified: false,
          });
      })
      .catch((e: unknown) => active && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      active = false;
    };
  }, []);
  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(label);
    setError("");
    setNotice("");
    try {
      await fn();
      await load();
      setNotice(`${label} completed.`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      try {
        await load();
      } catch {}
    } finally {
      setBusy("");
    }
  }
  const jobs: CareerOpportunity[] = data?.jobs || [],
    apps: CareerApplication[] = data?.applications || [],
    runs: DiscoveryRun[] = data?.runs || [],
    settings = data?.settings;
  const integrationCheck = data?.integrationCheck;
  const openReview = (a: CareerApplication) => {
    setError("");
    setNotice("");
    setReview(a);
    setResume("");
    setConsent(false);
    setEligible(false);
  };
  const reviewBlockers = review && settings ? [
    !settings.live ? "Live Tsenta initiation is disabled." : "",
    review.score < settings.minMatch ? `AI relevance is below the configured ${settings.minMatch}/100 threshold. Use the original listing if appropriate.` : "",
    !resume.trim() && !(review.pdfAvailable && settings.generatedPdfSharing) ? "Provide a reviewed PDF URL or configure generated PDF sharing." : "",
  ].filter(Boolean) : [];
  return (
    <main className="space-y-6 text-inherit">
      <header>
        <p className="text-xs font-medium uppercase tracking-widest opacity-70">
          Personal OS · Career Studio
        </p>
        <h1 className="text-3xl font-semibold mt-2">Career Studio</h1>
        <p className="mt-2 opacity-75">
          Fractional technology leadership and AI consulting · private
          opportunity pipeline
        </p>
      </header>
      <nav className="flex flex-wrap gap-2" aria-label="Career sections">
        {[
          "Overview",
          "Opportunities",
          "Career profile",
          "Applications",
          "Integrations",
        ].map((t) => (
          <button
            key={t}
            className={tab === t ? button : secondary}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </nav>
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/60 p-3 text-sm"
        >
          {error}
        </div>
      )}
      {notice && (
        <div
          role="status"
          className="rounded-lg border border-[var(--primary)]/60 p-3 text-sm"
        >
          {notice}
        </div>
      )}
      {!data && (
        <button
          disabled={!!busy}
          className={secondary}
          onClick={() => void run("Refresh", load)}
        >
          Retry loading
        </button>
      )}
      {tab === "Overview" && settings && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              [
                "Gross monthly target",
                `₹${settings.target.toLocaleString("en-IN")}`,
              ],
              ["Weekly hours", settings.hours],
              ["Initial shortlist", jobs.filter((j) => j.eligible).length],
              ["Application drafts", apps.length],
            ].map(([label, value]) => (
              <section className={panel} key={String(label)}>
                <p className="text-xs opacity-75">{label}</p>
                <p className="text-2xl font-semibold">{value}</p>
              </section>
            ))}
          </div>
          <section className={panel}>
            <h2 className="font-semibold">Income strategy</h2>
            <p className="text-sm">
              Target two recurring clients. At {settings.hours} billable
              hours/week the required average hourly rate is ₹
              {Math.ceil(
                settings.target / ((settings.hours * 52) / 12),
              ).toLocaleString("en-IN")}
              . Pay, actual workload, India eligibility and conflicts must be
              verified before starting an application.
            </p>
            <p className="text-sm">
              Scheduled discovery: {settings.scheduled ? "enabled" : "disabled"}
              . Automatic CV preparation:{" "}
              {settings.autoCv ? "enabled" : "disabled"}. Live Tsenta
              initiation:{" "}
              {settings.live ? "enabled with explicit consent" : "disabled"}.
            </p>
            {!settings.globalEnabled && <p className="text-sm text-amber-500">Global scheduler is off. Set PERSONAL_OS_AUTOMATION_ENABLED=true in the backend and restart; this also activates other Personal OS schedules.</p>}
            {settings.globalEnabled && !settings.discoveryEnabled && <p className="text-sm text-amber-500">Set CAREER_AUTO_DISCOVERY_ENABLED=true in the backend and restart.</p>}
            {settings.globalEnabled && !settings.cvEnabled && <p className="text-sm text-amber-500">Set CAREER_AUTO_CV_ENABLED=true in the backend and restart.</p>}
            {!data?.profile?.verifiedAt && <p className="text-sm">CV automation needs your one-time profile approval. <button className="underline" onClick={() => setTab("Career profile")}>Review your prefilled profile</button>.</p>}
            {settings.autoCv && data?.profile?.verifiedAt && <p className="text-sm opacity-75">CV preparation runs after discovery and checks for new work every 15 minutes, subject to daily limits and AI budget. Final application review is separate.</p>}
            <button
              className={button}
              disabled={!!busy}
              onClick={() =>
                void run("Discovery", () => api("/discover", "POST"))
              }
            >
              {busy === "Discovery" ? "Searching…" : "Discover opportunities"}
            </button>{" "}
            <button
              className={secondary}
              disabled={!!busy}
              onClick={() => void run("Refresh", load)}
            >
              Refresh
            </button>
            {" "}
            <button className={secondary} onClick={() => setTab("Applications")}>
              Review applications ({apps.length})
            </button>
          </section>
        </>
      )}
      {tab === "Career profile" && (
        <section className={panel}>
          <h2 className="font-semibold">Verified career profile</h2>
          <p className="text-sm opacity-75">
            Your existing founder roles and project experience are prefilled as editable suggestions. Review them once and remove anything you cannot substantiate or disclose. No education, dates, metrics or contact details have been guessed. Once verified, HSAKAA uses the saved facts to prepare CVs automatically.
          </p>
          {data?.profile?.verifiedAt ? <p className="text-sm opacity-75">Profile saved. Edit only when something changes; automatic CVs use the saved version.</p> : <p className="text-sm opacity-75">Add your application email, phone and postal code before saving if you intend to apply. Private CV drafts can be generated without these details, but an incomplete draft cannot be submitted.</p>}
          <div className="grid sm:grid-cols-2 gap-3">
            {(
              [
                ["firstName", "First name"],
                ["lastName", "Last name"],
                ["email", "Application email"],
                ["phone", "Phone incl. country code"],
                ["zip", "Postal code"],
              ] as const
            ).map(([k, label]) => (
              <label className="space-y-1 text-sm" key={k}>
                <span>{label}</span>
                <input
                  className={inputClass}
                  value={profile[k]}
                  onChange={(e) =>
                    setProfile((p) => ({
                      ...p,
                      [k]: e.target.value,
                      verified: false,
                    }))
                  }
                />
              </label>
            ))}
          </div>
          <label className="block text-sm space-y-1">
            <span>Verified facts (one per line)</span>
            <textarea
              className={inputClass}
              rows={14}
              value={profile.facts}
              onChange={(e) =>
                setProfile((p) => ({
                  ...p,
                  facts: e.target.value,
                  verified: false,
                }))
              }
            />
          </label>
          <label className="flex gap-2 text-sm">
            <input
              type="checkbox"
              checked={profile.verified}
              onChange={(e) =>
                setProfile((p) => ({ ...p, verified: e.target.checked }))
              }
            />
            I confirm these facts and contact details are accurate and may be
            used in my applications.
          </label>
          <button
            className={button}
            disabled={!!busy || !profile.verified}
            onClick={() =>
              void run("Profile save", () =>
                api("/profile", "PUT", {
                  ...profile,
                  facts: profile.facts
                    .split("\n")
                    .map((s) => s.trim())
                    .filter(Boolean),
                }),
              )
            }
          >
            Save verified profile
          </button>
        </section>
      )}
      {tab === "Opportunities" && (
        <section className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <button
              className={button}
              disabled={!!busy}
              onClick={() =>
                void run("Discovery", () => api("/discover", "POST"))
              }
            >
              {busy === "Discovery" ? "Searching…" : "Discover now"}
            </button>
            <label className="text-sm flex gap-2">
              <input
                type="checkbox"
                checked={showAll}
                onChange={(e) => setShowAll(e.target.checked)}
              />
              Include rejected listings
            </label>
            <span className="text-sm opacity-75">
              {jobs.length} recent source records · compensation and eligibility
              not independently verified
            </span>
          </div>
          {jobs
            .filter((j) => showAll || j.eligible)
            .map((j) => {
              const existing = apps.find((a) => a.jobId === j._id || a._id === j._id);
              return (
                <article className={panel} key={j._id}>
                  <div className="flex flex-wrap justify-between gap-2">
                    <div>
                      <h2 className="font-semibold">{j.title}</h2>
                      <p className="text-sm opacity-75">
                        {j.company} · {j.location || "Location unknown"} ·{" "}
                        {j.type || "Type unknown"}
                      </p>
                    </div>
                    <span className="text-sm">
                      {j.eligible
                        ? `Initial relevance ${j.score}/100`
                        : "Filtered"}
                    </span>
                  </div>
                  <p className="text-sm">
                    {j.salary || "Pay not disclosed"} · {j.geography}
                  </p>
                  <p className="text-sm opacity-75">{j.reason}</p>
                  <details>
                    <summary className="cursor-pointer text-sm">
                      Job description
                    </summary>
                    <div className="whitespace-pre-wrap break-words text-sm mt-2">
                      {j.description}
                    </div>
                  </details>
                  <div className="flex flex-wrap gap-2 items-center">
                    <a
                      className="underline text-sm"
                      href={j.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Original application ·{" "}
                      {j.source === "himalayas" ? "Himalayas" : j.source}
                    </a>
                    {j.source === "himalayas" && (
                      <a
                        href="https://himalayas.app"
                        target="_blank"
                        rel="noreferrer"
                        className="underline text-xs"
                      >
                        Source: Himalayas
                      </a>
                    )}
                    <button
                      className={secondary}
                      disabled={
                        !!busy || (!existing && !j.eligible)
                      }
                      onClick={() => {
                        if (existing) {
                          openReview(existing);
                          return;
                        }
                        void run("Tailored draft", async () => {
                          const a = await api<CareerApplication>(
                            `/opportunities/${j._id}/draft`,
                            "POST",
                          );
                          openReview(a);
                          setTab("Applications");
                        });
                      }}
                    >
                      {existing ? "Review draft" : "Prepare tailored draft"}
                    </button>
                  </div>
                </article>
              );
            })}
          {!jobs.length && (
            <p className="opacity-75 text-sm">
              No discoveries yet. Run discovery in Integrations or here.
            </p>
          )}
        </section>
      )}
      {tab === "Applications" && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Saved applications ({apps.length})</h2>
            <button className={secondary} disabled={!!busy} onClick={() => void run("Refresh", load)}>
              {busy === "Refresh" ? "Refreshing…" : "Refresh drafts"}
            </button>
          </div>
          {apps.map((a) => (
            <article className={panel} key={a._id}>
              <h2 className="font-semibold">
                {a.title} · {a.company}
              </h2>
              <p className="text-sm">
                {a.state} · AI relevance {a.score}/100 ·{" "}
                {a.providerStatus || "Not submitted"}
              </p>
              <p className="text-sm opacity-75">{a.reason}</p>
              <div className="flex flex-wrap gap-2">
                <button className={button} disabled={!!busy} onClick={() => openReview(a)}>
                  Review draft
                </button>
                {a.providerId && (
                  <button
                    className={secondary}
                    disabled={!!busy}
                    onClick={() =>
                      void run("Status refresh", () =>
                        api(`/applications/${a._id}/refresh`, "POST"),
                      )
                    }
                  >
                    Refresh provider status
                  </button>
                )}
                <a
                  className="underline text-sm"
                  href={a.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Original listing
                </a>
              </div>
            </article>
          ))}
          {!apps.length && (
            <p className="text-sm opacity-75">
              No drafts yet. Save your profile, discover jobs and prepare a
              draft.
            </p>
          )}
        </section>
      )}
      {tab === "Integrations" && (
        <section className="space-y-3">
          <div className={panel}>
            <h2 className="font-semibold">API connections</h2>
            <p className="text-sm opacity-75">
              Configuration reflects the current backend. Verification below is from the
              last connection check, not from historical discovery runs.
            </p>
            {settings?.providers.map((p) => {
              const result = integrationCheck?.providers.find((r) => r.provider === p.name);
              return (
                <div key={p.name} className="rounded-xl border border-current/15 p-3 space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-medium capitalize">{p.name}</p>
                    <span className={p.configured ? "text-xs font-medium text-emerald-500" : "text-xs font-medium text-amber-500"}>
                      {p.configured ? "Key configured" : p.name === "himalayas" ? "Public access (key optional)" : "Key missing"}
                    </span>
                  </div>
                  <p className="text-sm">
                    {result && result.configured === p.configured
                      ? result.ok
                        ? result.returned === undefined
                          ? "Last check: connected (read-only)"
                          : `Last check: connected · ${result.returned} diagnostic results returned`
                        : `Last check failed: ${result.error || "Provider error"}`
                      : "Current configuration not yet verified"}
                  </p>
                  {result && result.configured === p.configured && (
                    <p className="text-xs opacity-60">{new Date(result.checkedAt).toLocaleString()}</p>
                  )}
                </div>
              );
            })}
            <p className="text-sm">
              Tsenta mode: {settings?.keyMode || "unknown"}. Connection checks never create applications.
            </p>
            <p className="text-xs opacity-70">
              Connection checks use one diagnostic request per provider, may consume API quota,
              and can run once per minute independently of discovery. Zero diagnostic results are not an authentication error.
            </p>
            <div className="flex flex-wrap gap-2">
              <button className={button} disabled={!!busy}
                onClick={() => void run("API connection check", () => api("/integrations/check", "POST"))}>
                {busy === "API connection check" ? "Checking APIs…" : "Check all API connections"}
              </button>
              <button className={secondary} disabled={!!busy}
                onClick={() => void run("Discovery", () => api("/discover", "POST"))}>
                {busy === "Discovery" ? "Searching…" : "Discover opportunities"}
              </button>
            </div>
          </div>
          <div className={panel}>
            <h2 className="font-semibold">Discovery history</h2>
            <p className="text-xs opacity-70">Historical results reflect the configuration at the time of each run. Use the connection check above for current verification.</p>
            {runs.map((r) => (
              <div
                key={r._id}
                className="border-b border-current/15 pb-2 text-sm"
              >
                <p>
                  {r.query} · {r.state} ·{" "}
                  {new Date(r.createdAt).toLocaleString()}
                </p>
                {r.providers?.map((p) => (
                  <p key={p.provider} className="opacity-75">
                    {p.provider}: {p.ok ? `${p.saved} records saved${p.returned === undefined ? "" : ` / ${p.returned} returned`}` : p.error}
                  </p>
                ))}
              </div>
            ))}
            {!runs.length && <p className="text-sm">No runs recorded.</p>}
          </div>
        </section>
      )}
      {review && (
        <DraftReviewDialog
          key={review._id}
          title={`${review.title} · ${review.company}`}
          error={error}
          onClose={() => setReview(null)}
          closingDisabled={busy === "Tsenta initiation"}
        >
          <p className="text-sm opacity-80">{review.state} · AI relevance {review.score}/100 · {review.providerStatus || "Not submitted"}</p>
          {review.reason && <p className="text-sm opacity-80">{review.reason}</p>}
          <a className="underline text-sm block" href={review.url} target="_blank" rel="noreferrer">Open original listing</a>
          <h3 className="text-sm font-semibold">Tailored CV content</h3>
          <pre className="whitespace-pre-wrap break-words text-sm border border-current/15 p-3 rounded-lg">
            {review.cv || "No CV text was saved for this application."}
          </pre>
          <button
            className={secondary}
            disabled={!review.cv?.trim()}
            onClick={() => download(review.cv, "career-tailored-cv.txt")}
          >
            Download CV text
          </button>
          {review.pdfAvailable ? (
            <button
              className={secondary + " ml-2"}
              disabled={!!busy}
              onClick={() => {
                setError("");
                setBusy("PDF download");
                void downloadPdf(review._id)
                  .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
                  .finally(() => setBusy(""));
              }}
            >
              {busy === "PDF download" ? "Downloading…" : "Download ATS PDF"}
            </button>
          ) : <p className="text-xs opacity-70">PDF unavailable for this draft. You can still download the CV text.</p>}
          <h3 className="text-sm font-semibold">Cover letter draft</h3>
          <pre className="whitespace-pre-wrap break-words text-sm border border-current/15 p-3 rounded-lg">
            {review.coverLetter || "No cover letter was saved for this application."}
          </pre>
          <button
            className={secondary}
            disabled={!review.coverLetter?.trim()}
            onClick={() =>
              download(review.coverLetter, "career-cover-letter.txt")
            }
          >
            Download cover letter
          </button>
          {review.source === "jsearch" && review.state === "draft" && (
            <div className="space-y-3 border-t border-current/15 pt-3">
              <p className="text-sm">
                Live initiation is {settings?.live ? "enabled" : "disabled"}
                . Verify this is a direct employer listing, review the
                generated PDF. You may use its expiring backend link if
                configured, or supply your own reviewed PDF URL. Tsenta may
                contact the employer during setup; final form review is
                requested in Tsenta.
              </p>
              <label className="block text-sm">
                Reviewed PDF URL (optional when generated PDF sharing is
                configured)
                <input
                  className={inputClass}
                  value={resume}
                  onChange={(e) => setResume(e.target.value)}
                  placeholder="https://…"
                />
              </label>
              <label className="flex gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={eligible}
                  onChange={(e) => setEligible(e.target.checked)}
                />
                I verified the employer, India eligibility, hours,
                compensation, and conflicts.
              </label>
              <label className="flex gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                />
                I authorize Tsenta to process my application and CV for this
                specific employer.
              </label>
              {reviewBlockers.length > 0 && (
                <ul className="list-disc space-y-1 pl-5 text-xs text-amber-300">
                  {reviewBlockers.map((reason) => <li key={reason}>{reason}</li>)}
                </ul>
              )}
              <button
                className={button}
                disabled={!!busy || !settings?.live || reviewBlockers.length > 0 || !eligible || !consent || !review.cv?.trim()}
                onClick={() =>
                  void run("Tsenta initiation", async () => {
                    await api(`/applications/${review._id}/start`, "POST", {
                      resumeUrl: resume,
                      consent,
                      eligibilityConfirmed: eligible,
                    });
                    setReview(null);
                  })
                }
              >
                Start application for review
              </button>
            </div>
          )}
          {review.source !== "jsearch" && (
            <p className="text-sm opacity-80">Apply through the original listing after reviewing your CV and cover letter.</p>
          )}
          {review.source === "jsearch" && review.state !== "draft" && (
            <a
              className="underline text-sm block"
              href="https://enterprise.tsenta.com"
              target="_blank"
              rel="noreferrer"
            >
              Review employer form and approve in Tsenta dashboard
            </a>
          )}
        </DraftReviewDialog>
      )}
    </main>
  );
}
