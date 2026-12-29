import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { SkillIntelligence } from "@/components/admin/hobbies/SkillIntelligence";

export default function SkillIntelligencePage(){
  return <main className="space-y-6">
    <AdminPageHeader eyebrow="Personal OS · Skill Development" title="Skill Intelligence" description="Measure real performance, compare repeatable tests and practise your weakest evidenced skill."/>
    <SkillIntelligence/>
  </main>;
}
