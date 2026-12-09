export type SubjectSlug =
  | "hindi"
  | "english"
  | "maths"
  | "science"
  | "social-science"
  | "sanskrit";

export type TierNumber = 1 | 2 | 3 | 4;

export type CodeVisibilityMode = "now" | "sunday" | "today_to_sunday";

export type RedemptionStatus =
  | "pending"
  | "pending_approval"
  | "approved"
  | "delayed_refunded";

export interface SubjectMeta {
  slug: SubjectSlug;
  title: string;
  bookName: string;
  medium: string;
  badgeText: string;
  accent: string;
}

export interface TierMeta {
  tier: TierNumber;
  name: string;
  difficultyLabel: string;
  unlockThresholdPct: number;
}

export interface McqItem {
  id: string;
  subject: SubjectSlug;
  tier: TierNumber;
  level?: TierNumber | string;
  chapter: string;
  chapterNumber?: number | string;
  passageId?: string;
  passage?: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TierProgressEntry {
  attemptedIds: string[];
  correctIds: string[];
}

export interface DailySubjectEntry {
  date: string;
  questionsAnswered: number;
  answeredIds: string[];
  batchQuestionIds: string[];
  batchCompleted: boolean;
  completedQuestionIds: string[];
}

export interface RedemptionItem {
  id: string;
  tierId?: string;
  tierLabel: string;
  rewardLabel?: string;
  amountRupees?: number;
  coinsSpent: number;
  date: string;
  createdAt?: string;
  status: RedemptionStatus;
  giftCode?: string;
  code?: string;
  codeVisibilityMode?: CodeVisibilityMode;
  codeRevealFromMs?: number;
  codeRevealUntilMs?: number;
  delayDays?: number;
  delayNotice?: string;
}

export interface AdminBroadcastItem {
  id: string;
  message: string;
  createdAt: string;
  expiresAt: number;
}

export interface ActivityHistoryEntry {
  id: string;
  summary: string;
  coinDelta: number;
  dateTime: string;
  dateKey?: string;
}

export interface ActivityLogEntry {
  id: string;
  summary: string;
  coinDelta: number;
  dateTime: string;
  dateKey?: string;
}

export interface RewardTier {
  id: string;
  amountRupees: number;
  coins: number;
  rewardLabel: string;
}

export interface LocalPlayerState {
  studentName: string;
  todayDate: string;
  totalCoins: number;
  coinsEarnedToday: number;
  dailyCoinCap: number;
  dailyQuestionsPerSubject: number;
  minSubjectsPerDay: number;
  correctPoints: number;
  wrongPenalty: number;
  cooldownSeconds: number;
  subjectsPlayedToday: SubjectSlug[];
  dailyBySubject: Record<SubjectSlug, DailySubjectEntry>;
  tierProgress: Record<SubjectSlug, Record<TierNumber, TierProgressEntry>>;
  redemptions: RedemptionItem[];
  broadcastHistory?: AdminBroadcastItem[];
  activityHistory?: ActivityHistoryEntry[];
  activityLogs?: ActivityLogEntry[];
  dismissedRedeemIds?: string[];
  stateVerification?: string;
}

export const PLAYER_STATE_STORAGE_KEY = "class6_quest_player_state_v1";

export const SUBJECTS: ReadonlyArray<SubjectMeta> = [
  {
    slug: "hindi",
    title: "हिन्दी",
    bookName: "किसलय भाग-1 (Bihar SCERT)",
    medium: "हिन्दी",
    badgeText: "भाषा",
    accent: "from-red-500 to-orange-500",
  },
  {
    slug: "english",
    title: "अंग्रेज़ी",
    bookName: "Radiant Part-1 (Bihar SCERT)",
    medium: "अंग्रेज़ी",
    badgeText: "भाषा",
    accent: "from-blue-500 to-cyan-500",
  },
  {
    slug: "maths",
    title: "गणित",
    bookName: "गणित परिचय भाग-1 (BTBC)",
    medium: "हिन्दी",
    badgeText: "संख्या व तर्क",
    accent: "from-green-500 to-emerald-600",
  },
  {
    slug: "science",
    title: "विज्ञान",
    bookName: "विज्ञान एवं प्रौद्योगिकी (BTBC)",
    medium: "हिन्दी",
    badgeText: "प्रयोग व खोज",
    accent: "from-orange-500 to-amber-500",
  },
  {
    slug: "social-science",
    title: "सामाजिक विज्ञान",
    bookName: "हमारी दुनिया / अतीत से वर्तमान",
    medium: "हिन्दी",
    badgeText: "इतिहास व भूगोल",
    accent: "from-yellow-500 to-amber-600",
  },
  {
    slug: "sanskrit",
    title: "संस्कृत",
    bookName: "अमोदिनी भाग-1 (Bihar SCERT)",
    medium: "संस्कृत + हिन्दी",
    badgeText: "शास्त्रीय भाषा",
    accent: "from-sky-500 to-blue-600",
  },
];

export const TIER_INFO: Record<TierNumber, TierMeta> = {
  1: {
    tier: 1,
    name: "लेवल 1",
    difficultyLabel: "आसान / नींव",
    unlockThresholdPct: 0,
  },
  2: {
    tier: 2,
    name: "लेवल 2",
    difficultyLabel: "मध्यम",
    unlockThresholdPct: 90,
  },
  3: {
    tier: 3,
    name: "लेवल 3",
    difficultyLabel: "अभ्यास",
    unlockThresholdPct: 90,
  },
  4: {
    tier: 4,
    name: "लेवल 4",
    difficultyLabel: "चुनौती",
    unlockThresholdPct: 90,
  },
};

export const REWARD_TIERS: ReadonlyArray<RewardTier> = [
  { id: "mount-9", amountRupees: 9, coins: 70, rewardLabel: "Google Play Recharge ₹9" },
  { id: "mount-29", amountRupees: 29, coins: 180, rewardLabel: "Google Play Recharge ₹29" },
  { id: "mount-59", amountRupees: 59, coins: 350, rewardLabel: "Google Play Recharge ₹59" },
  { id: "mount-99", amountRupees: 99, coins: 650, rewardLabel: "Google Play Recharge ₹99" },
  { id: "mount-159", amountRupees: 159, coins: 900, rewardLabel: "Google Play Recharge ₹159" },
  { id: "mount-299", amountRupees: 299, coins: 1800, rewardLabel: "Google Play Recharge ₹299" },
  { id: "mount-499", amountRupees: 499, coins: 3000, rewardLabel: "Google Play Recharge ₹499" },
  { id: "mount-799", amountRupees: 799, coins: 4700, rewardLabel: "Google Play Recharge ₹799" },
];

export function getTodayKey(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getCurrentWeekKey(date: Date = new Date()): string {
  const d = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  );
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7
  );
  return `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

export function isSundayToday(date: Date = new Date()): boolean {
  return date.getDay() === 0;
}

export function isRedemptionDayAllowed(date: Date = new Date()): boolean {
  return isSundayToday(date);
}

export function hasRedeemedThisWeek(
  state: LocalPlayerState,
  date: Date = new Date()
): boolean {
  const weekKey = getCurrentWeekKey(date);
  const list = state.redemptions ?? [];
  return list.some((item) => {
    const rawDate = item.createdAt || item.date;
    if (!rawDate) return false;
    const parsed = new Date(rawDate);
    if (Number.isNaN(parsed.getTime())) return false;
    return getCurrentWeekKey(parsed) === weekKey;
  });
}

export function getUpcomingSundayEndMs(fromDate: Date = new Date()): number {
  const end = new Date(fromDate);
  const day = end.getDay();
  const daysUntilSunday = day === 0 ? 0 : 7 - day;
  end.setDate(end.getDate() + daysUntilSunday);
  end.setHours(23, 59, 59, 999);
  return end.getTime();
}

export function canViewRedemptionCode(
  item: RedemptionItem,
  nowMs: number = Date.now()
): boolean {
  if (!item.giftCode && !item.code) return false;
  const mode = item.codeVisibilityMode ?? "now";
  if (mode === "now") {
    return item.codeRevealFromMs ? nowMs >= item.codeRevealFromMs : true;
  }
  if (mode === "sunday") {
    return new Date(nowMs).getDay() === 0;
  }
  const afterStart = item.codeRevealFromMs ? nowMs >= item.codeRevealFromMs : true;
  const beforeEnd = item.codeRevealUntilMs
    ? nowMs <= item.codeRevealUntilMs
    : nowMs <= getUpcomingSundayEndMs(new Date(nowMs));
  return afterStart && beforeEnd;
}

function createEmptyDailyEntry(todayKey: string): DailySubjectEntry {
  return {
    date: todayKey,
    questionsAnswered: 0,
    answeredIds: [],
    batchQuestionIds: [],
    batchCompleted: false,
    completedQuestionIds: [],
  };
}

function createEmptyDailyBySubject(
  todayKey: string
): Record<SubjectSlug, DailySubjectEntry> {
  return {
    hindi: createEmptyDailyEntry(todayKey),
    english: createEmptyDailyEntry(todayKey),
    maths: createEmptyDailyEntry(todayKey),
    science: createEmptyDailyEntry(todayKey),
    "social-science": createEmptyDailyEntry(todayKey),
    sanskrit: createEmptyDailyEntry(todayKey),
  };
}

function createEmptyTierProgress(): Record<
  SubjectSlug,
  Record<TierNumber, TierProgressEntry>
> {
  const makeTiers = (): Record<TierNumber, TierProgressEntry> => ({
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

export function createDefaultPlayerState(
  studentName = "छात्र"
): LocalPlayerState {
  const todayKey = getTodayKey();
  return {
    studentName,
    todayDate: todayKey,
    totalCoins: 0,
    coinsEarnedToday: 0,
    dailyCoinCap: 60,
    dailyQuestionsPerSubject: 5,
    minSubjectsPerDay: 2,
    correctPoints: 5,
    wrongPenalty: 1,
    cooldownSeconds: 3,
    subjectsPlayedToday: [],
    dailyBySubject: createEmptyDailyBySubject(todayKey),
    tierProgress: createEmptyTierProgress(),
    redemptions: [],
    broadcastHistory: [],
    activityHistory: [],
    activityLogs: [],
    dismissedRedeemIds: [],
    stateVerification: "genuine",
  };
}

export function getDefaultState(studentName = "छात्र"): LocalPlayerState {
  return createDefaultPlayerState(studentName);
}

export function normalizePlayerState(
  raw: Partial<LocalPlayerState> | null | undefined
): LocalPlayerState {
  const todayKey = getTodayKey();
  const base = createDefaultPlayerState(raw?.studentName || "छात्र");
  if (!raw) return base;

  const isSameDay = raw.todayDate === todayKey;
  const dailyLimit = Number(raw.dailyQuestionsPerSubject) || base.dailyQuestionsPerSubject;

  const mergedDaily: Record<SubjectSlug, DailySubjectEntry> = {
    ...base.dailyBySubject,
  };

  (Object.keys(mergedDaily) as SubjectSlug[]).forEach((slug) => {
    const incoming = raw.dailyBySubject?.[slug];
    const completedAllTime = Array.isArray(incoming?.completedQuestionIds)
      ? incoming.completedQuestionIds
      : [];

    if (!incoming) {
      mergedDaily[slug] = createEmptyDailyEntry(todayKey);
      return;
    }

    const prevBatch = Array.isArray(incoming.batchQuestionIds)
      ? incoming.batchQuestionIds
      : [];
    const prevAnswered = Array.isArray(incoming.answeredIds)
      ? incoming.answeredIds
      : [];
    const wasCompleted =
      Boolean(incoming.batchCompleted) ||
      (prevBatch.length > 0 && prevAnswered.length >= Math.min(dailyLimit, prevBatch.length));

    if (isSameDay && incoming.date === todayKey) {
      // Same calendar day: keep exact current batch and progress
      mergedDaily[slug] = {
        date: todayKey,
        questionsAnswered: Number(incoming.questionsAnswered) || prevAnswered.length,
        answeredIds: prevAnswered,
        batchQuestionIds: prevBatch,
        batchCompleted: wasCompleted,
        completedQuestionIds: completedAllTime,
      };
    } else if (wasCompleted) {
      // New day (after 12:00 AM) AND yesterday's 5 questions were finished:
      // Clear batch so 5 brand-new unseen questions are assigned today
      mergedDaily[slug] = {
        date: todayKey,
        questionsAnswered: 0,
        answeredIds: [],
        batchQuestionIds: [],
        batchCompleted: false,
        completedQuestionIds: completedAllTime,
      };
    } else {
      // New day (after 12:00 AM) BUT yesterday's 5 questions were NOT finished:
      // Keep the exact same batchQuestionIds so the student finishes them first
      mergedDaily[slug] = {
        date: todayKey,
        questionsAnswered: prevAnswered.length,
        answeredIds: prevAnswered,
        batchQuestionIds: prevBatch,
        batchCompleted: false,
        completedQuestionIds: completedAllTime,
      };
    }
  });

  const mergedTiers = createEmptyTierProgress();
  (Object.keys(mergedTiers) as SubjectSlug[]).forEach((slug) => {
    ([1, 2, 3, 4] as TierNumber[]).forEach((t) => {
      const incomingTier = raw.tierProgress?.[slug]?.[t];
      mergedTiers[slug][t] = {
        attemptedIds: Array.isArray(incomingTier?.attemptedIds)
          ? incomingTier.attemptedIds
          : [],
        correctIds: Array.isArray(incomingTier?.correctIds)
          ? incomingTier.correctIds
          : [],
      };
    });
  });

  return {
    studentName: raw.studentName || base.studentName,
    todayDate: todayKey,
    totalCoins: Math.max(0, Number(raw.totalCoins) || 0),
    coinsEarnedToday: isSameDay
      ? Math.max(0, Number(raw.coinsEarnedToday) || 0)
      : 0,
    dailyCoinCap: Number(raw.dailyCoinCap) || base.dailyCoinCap,
    dailyQuestionsPerSubject: dailyLimit,
    minSubjectsPerDay: Number(raw.minSubjectsPerDay) || base.minSubjectsPerDay,
    correctPoints: Number(raw.correctPoints) || base.correctPoints,
    wrongPenalty: Number(raw.wrongPenalty) || base.wrongPenalty,
    cooldownSeconds:
      typeof raw.cooldownSeconds === "number"
        ? raw.cooldownSeconds
        : base.cooldownSeconds,
    subjectsPlayedToday:
      isSameDay && Array.isArray(raw.subjectsPlayedToday)
        ? raw.subjectsPlayedToday
        : [],
    dailyBySubject: mergedDaily,
    tierProgress: mergedTiers,
    redemptions: Array.isArray(raw.redemptions) ? raw.redemptions : [],
    broadcastHistory: Array.isArray(raw.broadcastHistory)
      ? raw.broadcastHistory
      : [],
    activityHistory: Array.isArray(raw.activityHistory)
      ? raw.activityHistory
      : [],
    activityLogs: Array.isArray(raw.activityLogs) ? raw.activityLogs : [],
    dismissedRedeemIds: Array.isArray(raw.dismissedRedeemIds)
      ? raw.dismissedRedeemIds.filter(
          (id): id is string => typeof id === "string"
        )
      : [],
    stateVerification:
      typeof raw.stateVerification === "string"
        ? raw.stateVerification
        : base.stateVerification,
  };
}

export function loadPlayerState(): LocalPlayerState {
  if (typeof window === "undefined") {
    return createDefaultPlayerState();
  }
  try {
    const rawStr = window.localStorage.getItem(PLAYER_STATE_STORAGE_KEY);
    if (!rawStr) return createDefaultPlayerState();
    const parsed = JSON.parse(rawStr) as Partial<LocalPlayerState>;
    return normalizePlayerState(parsed);
  } catch {
    return createDefaultPlayerState();
  }
}

export function savePlayerState(nextState: LocalPlayerState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      PLAYER_STATE_STORAGE_KEY,
      JSON.stringify(nextState)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function getSubjectDailyAnswered(
  state: LocalPlayerState,
  slug: SubjectSlug
): number {
  return state.dailyBySubject?.[slug]?.questionsAnswered ?? 0;
}

export function getTierCompletionPct(
  state: LocalPlayerState,
  slug: SubjectSlug,
  tier: TierNumber,
  totalQuestionsInTier = 50
): number {
  const prog = state.tierProgress?.[slug]?.[tier];
  if (!prog) return 0;
  const doneCount = Math.max(prog.attemptedIds.length, prog.correctIds.length);
  const safeTotal = Math.max(1, totalQuestionsInTier);
  return Math.min(100, Math.round((doneCount / safeTotal) * 100));
}

export function isTierUnlocked(
  state: LocalPlayerState,
  slug: SubjectSlug,
  tier: TierNumber
): boolean {
  if (tier === 1) return true;
  const prevTier = (tier - 1) as TierNumber;
  const prevPct = getTierCompletionPct(state, slug, prevTier);
  return prevPct >= TIER_INFO[tier].unlockThresholdPct;
}