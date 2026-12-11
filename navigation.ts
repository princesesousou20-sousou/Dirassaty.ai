import { Home, GraduationCap, Bot, BookOpen, FileText, Calculator, CalendarDays, Timer, Layers, Network,
  SquarePlay, FolderOpen, ChartColumn, Bell, Trophy, Settings, ShieldCheck, Lock, LifeBuoy, type LucideIcon } from "lucide-react";

export const GROUPS = [
  { id: "main", label: "الأساسي" }, { id: "learn", label: "التعلّم" }, { id: "organize", label: "التنظيم" },
  { id: "me", label: "تقدّمي" }, { id: "account", label: "الحساب" },
] as const;

export type NavItem = { id: string; path: string; label: string; icon: LucideIcon;
  group: (typeof GROUPS)[number]["id"]; phase: number; keywords: string[]; hidden?: boolean };

// Application Navigation Registry — single source of truth for menu, routes and the AI agent.
export const NAV: NavItem[] = [
  { id: "home", path: "/", label: "الرئيسية", icon: Home, group: "main", phase: 2, keywords: ["الرئيسيه", "accueil", "home"] },
  { id: "tutor", path: "/tutor", label: "المعلم الذكي", icon: GraduationCap, group: "main", phase: 6, keywords: ["معلم", "اشرح", "شرحلي", "فهمني", "explique", "tutor"] },
  { id: "agent", path: "/agent", label: "المساعد الذكي", icon: Bot, group: "main", phase: 5, keywords: ["مساعد", "agent"] },
  { id: "lessons", path: "/lessons", label: "الدروس التعليمية", icon: BookOpen, group: "learn", phase: 7, keywords: ["درس", "دروس", "cours", "lesson"] },
  { id: "exams", path: "/exams", label: "الفروض والاختبارات", icon: FileText, group: "learn", phase: 7, keywords: ["فرض", "فروض", "اختبار", "امتحان", "باك", "بيام", "bac", "bem", "sujet"] },
  { id: "flashcards", path: "/flashcards", label: "البطاقات التعليمية", icon: Layers, group: "learn", phase: 11, keywords: ["بطاقات", "flashcard"] },
  { id: "summaries", path: "/summaries", label: "الملخصات والخرائط الذهنية", icon: Network, group: "learn", phase: 12, keywords: ["لخص", "لخصلي", "ملخص", "خريطه ذهنيه", "résumé", "summary"] },
  { id: "youtube", path: "/youtube", label: "البحث في YouTube", icon: SquarePlay, group: "learn", phase: 13, keywords: ["يوتيوب", "فيديو", "استاذ", "youtube", "vidéo"] },
  { id: "average", path: "/average", label: "حاسبة المعدل والمعاملات", icon: Calculator, group: "organize", phase: 8, keywords: ["معدل", "معاملات", "moyenne", "average"] },
  { id: "planner", path: "/planner", label: "المنظم الدراسي والتذكيرات", icon: CalendarDays, group: "organize", phase: 9, keywords: ["منظم", "تذكير", "فكرني", "الجاي", "غدوه", "rappel", "planner"] },
  { id: "focus", path: "/focus", label: "مؤقت التركيز", icon: Timer, group: "organize", phase: 10, keywords: ["تركيز", "ركز", "مؤقت", "pomodoro", "focus"] },
  { id: "library", path: "/library", label: "مكتبتي الشخصية", icon: FolderOpen, group: "me", phase: 14, keywords: ["مكتبتي", "ملفاتي", "library"] },
  { id: "progress", path: "/progress", label: "تقدمي وإحصائياتي", icon: ChartColumn, group: "me", phase: 14, keywords: ["تقدمي", "احصائيات", "stats"] },
  { id: "notifications", path: "/notifications", label: "مركز الإشعارات", icon: Bell, group: "me", phase: 15, keywords: ["اشعارات", "notification"] },
  { id: "achievements", path: "/achievements", label: "الإنجازات والمكافآت", icon: Trophy, group: "me", phase: 10, keywords: ["انجازات", "مكافات", "xp"] },
  { id: "settings", path: "/settings", label: "الإعدادات والحساب", icon: Settings, group: "account", phase: 3, keywords: ["اعدادات", "حسابي", "paramètres", "settings"] },
  { id: "security", path: "/settings", label: "الأمان وكلمة المرور", icon: Lock, group: "account", phase: 3, hidden: true, keywords: ["موط باس", "كلمه السر", "كلمه المرور", "mot de passe", "password"] },
  { id: "privacy", path: "/privacy", label: "سياسة الخصوصية", icon: ShieldCheck, group: "account", phase: 3, keywords: ["خصوصيه", "confidentialité", "privacy"] },
  { id: "help", path: "/help", label: "المساعدة والدعم", icon: LifeBuoy, group: "account", phase: 3, keywords: ["مساعده", "دعم", "aide", "help"] },
];

// Strips diacritics/hamza variants so dialect + typos still match (e.g. «نحب نبدل الموط باس»).
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0300-\u036f]/g, "")
  .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ");

// Longest keyword wins: «عندي فرض الأسبوع الجاي» → planner, not exams.
export function matchRoute(input: string): NavItem | undefined {
  const q = norm(input); let best: NavItem | undefined; let len = 0;
  for (const n of NAV) for (const k of n.keywords) {
    const nk = norm(k);
    if (nk.length > len && q.includes(nk)) { best = n; len = nk.length; }
  }
  return best;
}
