import Link from "next/link";
import { MediaStudioManager } from "@/components/admin/media/MediaStudioManager";
export default function MediaPage(){
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3">
      <div><p className="text-sm font-semibold">Personal brand · Aakash Vatsal</p><p className="mt-1 text-xs text-white/50">Company calendars and brand knowledge are managed separately.</p></div>
      <Link href="/admin/media/brands" className="rounded-lg bg-[#C6FF32] px-4 py-2 text-sm font-bold text-black">8lete &amp; Frayto Brand Studio</Link>
    </div>
    <MediaStudioManager/>
  </div>;
}
