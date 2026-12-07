export type SubjectSlug =
  | "hindi"
  | "english"
  | "maths"
  | "science"
  | "social-science"
  | "sanskrit";

export type TierNumber = 1 | 2 | 3 | 4;

export type CodeVisibilityMode = "now" | "sunday" | "today_to_sunday";

export interface SubjectMeta {
  slug: SubjectSlug;
  title: string;
  bookName: string;
  medium: "Hindi" | "English" | "Sanskrit / Hindi";
  accent: string;
  badgeText: string;
}

export interface McqItem {
  id: string;
  subject: SubjectSlug;
  tier: TierNumber;
  level: "Basic" | "Moderate" | "Advanced";
  chapter: string;
  passageId?: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface RewardTier {
  id: string;
  rupees: number;
  coins: number;
  rewardLabel: string;
  minDaysAtCap: number;
}

export interface SubjectDailyLog {
  date: string;
  questionsAnswered: number;
  answeredIds: string[];
}

export interface TierProgress {
  attemptedIds: string[];
  correctIds: string[];
}

export interface RedemptionItem {
  id: string;
  tierLabel: string;
  coinsSpent: number;
  rewardValue: string;
  status: "pending_approval" | "approved" | "delayed_refunded";
  date: string;
  weekKey?: string;
  giftCode?: string;
  codeVisibilityMode?: CodeVisibilityMode;
  codeRevealFromMs?: number;
  codeRevealUntilMs?: number;
  delayDays?: number;
  delayNotice?: string;
}

export interface ActivityLogEntry {
  id: string;
  summary: string;
  coinDelta: number;
  dateTime: string;
  dateKey: string;
}

export interface AdminBroadcastItem {
  id: string;
  message: string;
  createdAt: string;
  expiresAt: number;
}

export interface LocalPlayerState {
  studentName: string;
  stateVerification: "Genuine";
  totalCoins: number;
  coinsEarnedToday: number;
  readonly dailyCoinCap: 60;
  readonly correctPoints: 5;
  readonly wrongPenalty: 1;
  readonly cooldownSeconds: 5;
  readonly dailyQuestionsPerSubject: 5;
  readonly tierUnlockThresholdPct: 90;
  readonly questionsPerTier: 50;
  readonly redeemBlockedOnSunday: true;
  readonly maxRedeemsPerWeek: 1;
  minSubjectsPerDay: number;
  todayDate: string;
  subjectsPlayedToday: SubjectSlug[];
  dailyBySubject: Record<SubjectSlug, SubjectDailyLog>;
  tierProgress: Record<SubjectSlug, Record<TierNumber, TierProgress>>;
  redemptions: RedemptionItem[];
  activityHistory: ActivityLogEntry[];
  broadcastHistory: AdminBroadcastItem[];
}

export const SUBJECTS: SubjectMeta[] = [
  {
    slug: "hindi",
    title: "हिन्दी",
    bookName: "किसलय भाग-1 और व्याकरण",
    medium: "Hindi",
    accent: "from-rose-500 to-orange-500",
    badgeText: "200 सवाल • 4 लेवल",
  },
  {
    slug: "english",
    title: "अंग्रेजी (English)",
    bookName: "Radiance Part-1 और ग्रामर",
    medium: "English",
    accent: "from-sky-500 to-indigo-600",
    badgeText: "200 सवाल • 4 लेवल",
  },
  {
    slug: "maths",
    title: "गणित (Maths)",
    bookName: "कक्षा 6 गणित (SCERT)",
    medium: "Hindi",
    accent: "from-emerald-500 to-teal-600",
    badgeText: "200 सवाल • 4 लेवल",
  },
  {
    slug: "science",
    title: "विज्ञान (Science)",
    bookName: "कक्षा 6 विज्ञान (SCERT)",
    medium: "Hindi",
    accent: "from-violet-600 to-fuchsia-600",
    badgeText: "200 सवाल • 4 लेवल",
  },
  {
    slug: "social-science",
    title: "सामाजिक विज्ञान",
    bookName: "इतिहास, भूगोल और नागरिक",
    medium: "Hindi",
    accent: "from-amber-500 to-red-500",
    badgeText: "200 सवाल • 4 लेवल",
  },
  {
    slug: "sanskrit",
    title: "संस्कृत",
    bookName: "अमृता भाग-1 और व्याकरण",
    medium: "Sanskrit / Hindi",
    accent: "from-pink-600 to-rose-500",
    badgeText: "200 सवाल • 4 लेवल",
  },
];

export const TIER_INFO: Record<
  TierNumber,
  { name: string; difficultyLabel: string }
> = {
  1: { name: "लेवल 1", difficultyLabel: "आसान सवाल (50)" },
  2: { name: "लेवल 2", difficultyLabel: "थोड़ा कठिन (50)" },
  3: { name: "लेवल 3", difficultyLabel: "चैलेंज लेवल (50)" },
  4: { name: "लेवल 4", difficultyLabel: "बॉस लेवल (50)" },
};

export const REWARD_TIERS: RewardTier[] = [
  { id: "r10", rupees: 10, coins: 50, rewardLabel: "₹10", minDaysAtCap: 1 },
  { id: "r30", rupees: 30, coins: 140, rewardLabel: "₹30", minDaysAtCap: 2 },
  { id: "r50", rupees: 50, coins: 230, rewardLabel: "₹50", minDaysAtCap: 3 },
  { id: "r100", rupees: 100, coins: 460, rewardLabel: "₹100", minDaysAtCap: 5 },
  { id: "r160", rupees: 160, coins: 750, rewardLabel: "₹160", minDaysAtCap: 8 },
  { id: "r200", rupees: 200, coins: 930, rewardLabel: "₹200", minDaysAtCap: 10 },
  { id: "r500", rupees: 500, coins: 2400, rewardLabel: "₹500", minDaysAtCap: 20 },
  { id: "r800", rupees: 800, coins: 3500, rewardLabel: "₹800", minDaysAtCap: 30 },
];

export function getTodayKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isSundayToday(now: Date = new Date()): boolean {
  return now.getDay() === 0;
}

export function isRedemptionDayAllowed(now: Date = new Date()): boolean {
  return now.getDay() !== 0;
}

export function getUpcomingSundayEndMs(fromDate: Date = new Date()): number {
  const day = fromDate.getDay();
  const daysUntilSunday = day === 0 ? 0 : 7 - day;
  const endOfSunday = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate() + daysUntilSunday,
    23,
    59,
    59,
    999
  );
  return endOfSunday.getTime();
}

export function canViewRedemptionCode(
  item: RedemptionItem,
  now: Date = new Date()
): boolean {
  if (!item.giftCode) return false;
  const mode: CodeVisibilityMode = item.codeVisibilityMode || "sunday";
  const nowMs = now.getTime();

  if (mode === "now") {
    const startMs =
      typeof item.codeRevealFromMs === "number" ? item.codeRevealFromMs : 0;
    return nowMs >= startMs;
  }

  if (mode === "today_to_sunday") {
    const startMs =
      typeof item.codeRevealFromMs === "number" ? item.codeRevealFromMs : nowMs;
    const endMs =
      typeof item.codeRevealUntilMs === "number"
        ? item.codeRevealUntilMs
        : getUpcomingSundayEndMs(now);
    return nowMs >= startMs && nowMs <= endMs;
  }

  return now.getDay() === 0;
}

export function getCurrentWeekKey(now: Date = new Date()): string {
  const day = now.getDay();
  const diffToSunday = day === 0 ? 0 : 7 - day;
  const sunday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + diffToSunday
  );
  const y = sunday.getFullYear();
  const m = String(sunday.getMonth() + 1).padStart(2, "0");
  const d = String(sunday.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function hasRedeemedThisWeek(state: LocalPlayerState): boolean {
  const wk = getCurrentWeekKey();
  return state.redemptions.some((r) => r.weekKey === wk);
}

function emptyDailyMap(today: string): Record<SubjectSlug, SubjectDailyLog> {
  return {
    hindi: { date: today, questionsAnswered: 0, answeredIds: [] },
    english: { date: today, questionsAnswered: 0, answeredIds: [] },
    maths: { date: today, questionsAnswered: 0, answeredIds: [] },
    science: { date: today, questionsAnswered: 0, answeredIds: [] },
    "social-science": { date: today, questionsAnswered: 0, answeredIds: [] },
    sanskrit: { date: today, questionsAnswered: 0, answeredIds: [] },
  };
}

function emptyTierMap(): Record<
  SubjectSlug,
  Record<TierNumber, TierProgress>
> {
  const makeTiers = (): Record<TierNumber, TierProgress> => ({
    1: { attemptedIds: [], correctIds: [] },
    2: { attemptedIds: [], correctIds: [] },
    3: { attemptedIds: [], correctIds: [] },
    4: { attemptedIds: [], correctIds: [] },
  });
  return {
    hindi: makeTiers(),
    english: makeTiers(),
    maths: makeTiers(),
    science: makeTiers(),
    "social-science": makeTiers(),
    sanskrit: makeTiers(),
  };
}

export function getDefaultState(): LocalPlayerState {
  const today = getTodayKey();
  return {
    studentName: "Prince Pal",
    stateVerification: "Genuine",
    totalCoins: 0,
    coinsEarnedToday: 0,
    dailyCoinCap: 60,
    correctPoints: 5,
    wrongPenalty: 1,
    cooldownSeconds: 5,
    dailyQuestionsPerSubject: 5,
    tierUnlockThresholdPct: 90,
    questionsPerTier: 50,
    redeemBlockedOnSunday: true,
    maxRedeemsPerWeek: 1,
    minSubjectsPerDay: 3,
    todayDate: today,
    subjectsPlayedToday: [],
    dailyBySubject: emptyDailyMap(today),
    tierProgress: emptyTierMap(),
    redemptions: [],
    activityHistory: [],
    broadcastHistory: [],
  };
}

export function getTierCompletionPct(
  state: LocalPlayerState,
  subject: SubjectSlug,
  tier: TierNumber
): number {
  const prog = state.tierProgress?.[subject]?.[tier];
  if (!prog) return 0;
  return Math.min(
    100,
    Math.round((prog.attemptedIds.length / state.questionsPerTier) * 100)
  );
}

export function isTierUnlocked(
  state: LocalPlayerState,
  subject: SubjectSlug,
  tier: TierNumber
): boolean {
  if (tier === 1) return true;
  const prevTier = (tier - 1) as TierNumber;
  return (
    getTierCompletionPct(state, subject, prevTier) >=
    state.tierUnlockThresholdPct
  );
}

export function getSubjectDailyAnswered(
  state: LocalPlayerState,
  subject: SubjectSlug
): number {
  const today = getTodayKey();
  const entry = state.dailyBySubject?.[subject];
  if (!entry || entry.date !== today) return 0;
  return entry.questionsAnswered;
}

export function loadPlayerState(): LocalPlayerState {
  if (typeof window === "undefined") return getDefaultState();
  const defaults = getDefaultState();
  const raw = window.localStorage.getItem("class6_quest_state_v2");
  if (!raw) return defaults;

  try {
    const parsed = JSON.parse(raw);
    const today = getTodayKey();
    const isNewDay = parsed.todayDate !== today;

    const mergedDaily = emptyDailyMap(today);
    if (!isNewDay && parsed.dailyBySubject) {
      for (const sub of SUBJECTS) {
        const existing = parsed.dailyBySubject[sub.slug];
        if (existing && existing.date === today) {
          mergedDaily[sub.slug] = {
            date: today,
            questionsAnswered: Number(existing.questionsAnswered) || 0,
            answeredIds: Array.isArray(existing.answeredIds)
              ? existing.answeredIds
              : [],
          };
        }
      }
    }

    const mergedTierProgress = emptyTierMap();
    if (parsed.tierProgress) {
      for (const sub of SUBJECTS) {
        for (const t of [1, 2, 3, 4] as TierNumber[]) {
          const tp = parsed.tierProgress[sub.slug]?.[t];
          if (tp) {
            mergedTierProgress[sub.slug][t] = {
              attemptedIds: Array.isArray(tp.attemptedIds)
                ? tp.attemptedIds
                : [],
              correctIds: Array.isArray(tp.correctIds) ? tp.correctIds : [],
            };
          }
        }
      }
    }

    return {
      ...defaults,
      studentName: "Prince Pal",
      stateVerification: "Genuine",
      totalCoins: Math.max(0, Number(parsed.totalCoins) || 0),
      coinsEarnedToday: isNewDay
        ? 0
        : Math.min(60, Math.max(0, Number(parsed.coinsEarnedToday) || 0)),
      dailyCoinCap: 60,
      correctPoints: 5,
      wrongPenalty: 1,
      cooldownSeconds: 5,
      dailyQuestionsPerSubject: 5,
      tierUnlockThresholdPct: 90,
      questionsPerTier: 50,
      redeemBlockedOnSunday: true,
      maxRedeemsPerWeek: 1,
      minSubjectsPerDay: Math.max(1, Number(parsed.minSubjectsPerDay) || 3),
      todayDate: today,
      subjectsPlayedToday: isNewDay
        ? []
        : Array.isArray(parsed.subjectsPlayedToday)
        ? parsed.subjectsPlayedToday
        : [],
      dailyBySubject: mergedDaily,
      tierProgress: mergedTierProgress,
      redemptions: Array.isArray(parsed.redemptions) ? parsed.redemptions : [],
      activityHistory: Array.isArray(parsed.activityHistory)
        ? parsed.activityHistory
        : [],
      broadcastHistory: Array.isArray(parsed.broadcastHistory)
        ? parsed.broadcastHistory
        : [],
    };
  } catch {
    return defaults;
  }
}

export function savePlayerState(state: LocalPlayerState): void {
  if (typeof window === "undefined") return;
  const payload: LocalPlayerState = {
    ...state,
    studentName: "Prince Pal",
    stateVerification: "Genuine",
    totalCoins: Math.max(0, Number(state.totalCoins) || 0),
    coinsEarnedToday: Math.min(
      60,
      Math.max(0, Number(state.coinsEarnedToday) || 0)
    ),
    dailyCoinCap: 60,
    correctPoints: 5,
    wrongPenalty: 1,
    cooldownSeconds: 5,
    dailyQuestionsPerSubject: 5,
    tierUnlockThresholdPct: 90,
    questionsPerTier: 50,
    redeemBlockedOnSunday: true,
    maxRedeemsPerWeek: 1,
  };
  window.localStorage.setItem("class6_quest_state_v2", JSON.stringify(payload));
}