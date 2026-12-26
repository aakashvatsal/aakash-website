import type { ComponentType } from "react";
import {
  Activity,
  BellRing,
  BookOpen,
  Bot,
  Brain,
  Building2,
  BriefcaseBusiness,
  CheckSquare2,
  Clock3,
  FlaskConical,
  HandCoins,
  HeartPulse,
  LayoutDashboard,
  Music2,
  Network,
  Newspaper,
  Pill,
  Radio,
  Search,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserRound,
  Utensils,
} from "lucide-react";

type NavigationItem = {
  title: string;
  href?: string;
  icon?: ComponentType<{
    className?: string;
  }>;
  children?: NavigationItem[];
};

export const navigation: NavigationItem[] = [
  {
    title: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
  },
  {
    title: "Companies",
    href: "/admin/companies",
    icon: Building2,
  },
  {
    title: "Journal",
    href: "/admin/journal",
    icon: Newspaper,
  },
  {
    title: "Library",
    href: "/admin/library",
    icon: BookOpen,
  },
  {
    title: "Health",
    icon: HeartPulse,
    children: [
      {
        title: "Today",
        href: "/admin/health",
        icon: HeartPulse,
      },
      {
        title: "AI Plan",
        href: "/admin/health/plan",
        icon: Bot,
      },
      {
        title: "Gym",
        href: "/admin/health/gym",
        icon: Activity,
      },
      {
        title: "Progress",
        href: "/admin/health/progress",
        icon: TrendingUp,
      },
      {
        title: "Attention",
        href: "/admin/health/attention",
        icon: BellRing,
      },
      {
        title: "Diet",
        href: "/admin/health/diet",
        icon: Utensils,
      },
      {
        title: "Supplements",
        href: "/admin/health/supplements",
        icon: Pill,
      },
      {
        title: "Meditation",
        href: "/admin/health/meditation",
        icon: Brain,
      },
      {
        title: "Skincare",
        href: "/admin/health/skincare",
        icon: HeartPulse,
      },
      {
        title: "Haircare",
        href: "/admin/health/haircare",
        icon: Activity,
      },
      {
        title: "Intimate Care",
        href: "/admin/health/intimate-care",
        icon: HeartPulse,
      },
      {
        title: "Products",
        href: "/admin/health/products",
        icon: BookOpen,
      },
      {
        title: "Reports",
        href: "/admin/health/reports",
        icon: Activity,
      },
    ],
  },
  { title: "Career Studio", href: "/admin/career", icon: BriefcaseBusiness },
  { title: "Opportunity Studio", href: "/admin/opportunities", icon: FlaskConical },
  { title: "Wealth Studio", href: "/admin/wealth", icon: TrendingUp },
  {
    title: "Media Studio",
    href: "/admin/media",
    icon: Radio,
  },
  {
    title: "Hobbies",
    href: "/admin/hobbies",
    icon: Music2,
  },
  {
    title: "Now",
    href: "/admin/now",
    icon: Clock3,
  },
  {
    title: "Tasks",
    href: "/admin/tasks",
    icon: CheckSquare2,
  },
  {
    title: "Reminders",
    href: "/admin/reminders",
    icon: BellRing,
  },
  {
    title: "Brain Dump",
    href: "/admin/brain-dump",
    icon: Brain,
  },
  {
    title: "Fund",
    href: "/admin/fund",
    icon: HandCoins,
  },
  {
    title: "HSAKAA",
    icon: Bot,
    children: [
      {
        title: "Overview",
        href: "/admin/hsakaa",
        icon: LayoutDashboard,
      },
      {
        title: "Private Chat",
        href: "/admin/hsakaa/chat",
        icon: Bot,
      },
      {
        title: "People",
        href: "/admin/hsakaa/people",
        icon: UserRound,
      },
      {
        title: "Memory",
        href: "/admin/hsakaa/memory",
        icon: Brain,
      },
      {
        title: "Knowledge Graph",
        href: "/admin/hsakaa/graph",
        icon: Network,
      },
      {
        title: "Universal Search",
        href: "/admin/hsakaa/search",
        icon: Search,
      },
      {
        title: "Context Engine",
        href: "/admin/hsakaa/context",
        icon: Brain,
      },
      {
        title: "Proactive OS",
        href: "/admin/hsakaa/proactive",
        icon: BellRing,
      },
      {
        title: "Operations",
        href: "/admin/hsakaa/operations",
        icon: Activity,
      },
      {
        title: "Release Readiness",
        href: "/admin/hsakaa/release-readiness",
        icon: ShieldCheck,
      },
      {
        title: "Intelligence",
        href: "/admin/hsakaa/intelligence",
        icon: Activity,
      },
      {
        title: "Playground",
        href: "/admin/hsakaa/playground",
        icon: FlaskConical,
      },
    ],
  },
  {
    title: "Settings",
    href: "/admin/settings",
    icon: Settings,
  },
];

export function isRouteActive(
  pathname: string,
  href?: string,
) {
  if (!href) {
    return false;
  }

  if (href === "/admin") {
    return pathname === "/admin";
  }

  /*
   * Overview should only match exactly.
   * Otherwise HSAKAA child routes would
   * also highlight Overview.
   */
  if (href === "/admin/hsakaa" || href === "/admin/health") {
    return pathname === href;
  }

  return (
    pathname === href ||
    pathname.startsWith(`${href}/`)
  );
}

