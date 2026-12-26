import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { NowForm } from "@/components/admin/now/NowForm";
import { HobbyNowCard } from "@/components/admin/hobbies/HobbyNowCard";
import { getNowStatus } from "@/lib/api/now";
import { getHobbiesOverview } from "@/lib/api/hobbies";

export default async function AdminNowPage() {
  // These panels are independent: a practice API outage must never hide the Now form.
  const [status, hobbies] = await Promise.allSettled([
    getNowStatus(),
    getHobbiesOverview(),
  ]);

  return (
    <div className="space-y-8">
      <AdminPageHeader
        eyebrow="Live Status Dashboard"
        title="Now"
        description="Manage your current public status."
      />

      {status.status === "fulfilled" ? (
        <>
          {status.value === null && (
            <p className="rounded-xl border border-white/10 p-4 text-sm text-white/60">
              No current status. Create one using the form below.
            </p>
          )}
          <NowForm status={status.value} />
        </>
      ) : (
        <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-300">
          <p>{status.reason instanceof Error ? status.reason.message : "Failed to load current status."}</p>
          <p className="mt-2">The current status could not be verified. Retry before creating a new one.</p>
          <form method="get" action="/admin/now" className="mt-3">
            <button type="submit" className="rounded-lg border border-red-400/30 px-3 py-2 font-semibold">Retry</button>
          </form>
        </div>
      )}

      {hobbies.status === "fulfilled" ? (
        <HobbyNowCard overview={hobbies.value} />
      ) : (
        <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">
          Practice recommendations are unavailable: {hobbies.reason instanceof Error ? hobbies.reason.message : "Unable to load Hobbies."}
          <Link href="/admin/hobbies" className="ml-2 underline">Open Hobbies</Link>
        </div>
      )}
    </div>
  );
}
