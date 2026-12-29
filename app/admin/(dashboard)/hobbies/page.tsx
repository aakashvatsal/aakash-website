import Link from "next/link";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { HobbyRoadmapDashboard } from "@/components/admin/hobbies/HobbyRoadmapDashboard";
import { getHobbiesOverview, getHobbyPracticePlan } from "@/lib/api/hobbies";
import { getLibraryItems } from "@/lib/api/library";

export default async function HobbiesPage() {
  try {
    const [overview, practicePlan, library] = await Promise.all([
      getHobbiesOverview(),
      getHobbyPracticePlan(),
      getLibraryItems().then(items => ({ items, error: null })).catch((error: unknown) => ({
        items: [],
        error: error instanceof Error ? error.message : "Unable to load Library resources.",
      })),
    ]);

    return (
      <main className="space-y-8">
        <AdminPageHeader
          eyebrow="Personal OS · Deliberate Practice"
          title="Hobbies"
          description="Your skills, targets and next deliberate practice session. Learn against real evidence and your own deadline."
        />
        {library.error && (
          <div role="status" className="rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-200">Library resources could not be loaded. Other hobby controls remain available. {library.error}</div>
        )}
        <HobbyRoadmapDashboard
          initialOverview={overview}
          initialPracticePlan={practicePlan}
          libraryItems={library.items}
        />
      </main>
    );
  } catch (error) {
    return (
      <main className="space-y-8">
        <AdminPageHeader
          eyebrow="Personal OS · Deliberate Practice"
          title="Hobbies"
          description="Your active learning system."
        />
        <Link href="/admin/hobbies/skills" className="inline-flex rounded-xl bg-[#C6FF32] px-4 py-2.5 text-sm font-semibold text-black">Open Skill Intelligence →</Link>
        <div className="rounded-[24px] border border-red-400/20 bg-red-400/10 p-6 text-sm text-red-200">
          {error instanceof Error ? error.message : "Unable to load Hobbies."}
        </div>
      </main>
    );
  }
}
