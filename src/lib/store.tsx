import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";

import {
  computeMonthlyPlacements,
  computeMonthlyScoops,
  computeRedemptionCategories,
  computeRegionsFromUsers,
  computeStonePerformance,
  computeUserScoopStats,
  computeWeeklyDecember,
  type MonthlyPlacementPoint,
  type MonthlyScoopPoint,
  type RedemptionCategoryPoint,
  type WeeklyPlacementPoint,
} from "./metrics";
import {
  initialAchievementRatios,
  initialBroadcasts,
  initialFullSetBonuses,
  initialGames,
  initialLedger,
  initialMonthlyData,
  initialNudges,
  initialPhysicalGifts,
  initialRedemptionAudit,
  initialRegions,
  initialRewards,
  initialRules,
  initialScoopAdjustments,
  initialSeasons,
  initialSettings,
  initialStoneMilestones,
  initialUploads,
  initialUsers,
  initialVoucherRedemptions,
  type AchievementRatio,
  type AsmNudge,
  type Broadcast,
  type FullSetBonus,
  type GameSchedule,
  type LedgerEntry,
  type MonthlyDataSummary,
  type PhysicalGiftRedemption,
  type RedemptionAuditEntry,
  type Region,
  type Reward,
  type ScoopAuditEntry,
  type ScoopRule,
  type SeasonConfig,
  type Settings,
  type StoneMilestone,
  type StonePerformanceRow,
  type TeamUser,
  type UploadRecord,
  type VoucherRedemption,
} from "./mock-data";

type Setter<T> = Dispatch<SetStateAction<T>>;

/**
 * In-memory demo store. This is the single seam for a future backend:
 * swap the useState calls for API-backed queries and mutations.
 */
interface Store {
  regions: Region[];
  setRegions: Setter<Region[]>;
  monthlyPlacements: MonthlyPlacementPoint[];
  weeklyDecember: WeeklyPlacementPoint[];
  monthlyScoops: MonthlyScoopPoint[];
  redemptionCategories: RedemptionCategoryPoint[];
  stonePerformance: StonePerformanceRow[];
  users: TeamUser[];
  setUsers: Setter<TeamUser[]>;
  uploads: UploadRecord[];
  setUploads: Setter<UploadRecord[]>;
  monthlyData: Record<string, MonthlyDataSummary>;
  setMonthlyData: Setter<Record<string, MonthlyDataSummary>>;
  rewards: Reward[];
  setRewards: Setter<Reward[]>;
  rules: ScoopRule[];
  setRules: Setter<ScoopRule[]>;
  achievementRatios: AchievementRatio[];
  setAchievementRatios: Setter<AchievementRatio[]>;
  stoneMilestones: StoneMilestone[];
  setStoneMilestones: Setter<StoneMilestone[]>;
  fullSetBonuses: FullSetBonus[];
  seasons: SeasonConfig[];
  setSeasons: Setter<SeasonConfig[]>;
  games: GameSchedule[];
  setGames: Setter<GameSchedule[]>;
  voucherRedemptions: VoucherRedemption[];
  setVoucherRedemptions: Setter<VoucherRedemption[]>;
  physicalGifts: PhysicalGiftRedemption[];
  setPhysicalGifts: Setter<PhysicalGiftRedemption[]>;
  redemptionAudit: RedemptionAuditEntry[];
  setRedemptionAudit: Setter<RedemptionAuditEntry[]>;
  broadcasts: Broadcast[];
  setBroadcasts: Setter<Broadcast[]>;
  ledger: LedgerEntry[];
  setLedger: Setter<LedgerEntry[]>;
  scoopAdjustments: ScoopAuditEntry[];
  setScoopAdjustments: Setter<ScoopAuditEntry[]>;
  nudges: AsmNudge[];
  setNudges: Setter<AsmNudge[]>;
  activeAsmId: string;
  setActiveAsmId: Setter<string>;
  settings: Settings;
  setSettings: Setter<Settings>;
  resetDemoData: () => void;
}

export const STORE_STORAGE_KEY = "scoop-club-store-state-v1";

interface PersistedStoreState {
  baseRegions?: Region[];
  baseUsers?: TeamUser[];
  uploads?: UploadRecord[];
  monthlyData?: Record<string, MonthlyDataSummary>;
  rewards?: Reward[];
  rules?: ScoopRule[];
  achievementRatios?: AchievementRatio[];
  stoneMilestones?: StoneMilestone[];
  seasons?: SeasonConfig[];
  games?: GameSchedule[];
  voucherRedemptions?: VoucherRedemption[];
  physicalGifts?: PhysicalGiftRedemption[];
  redemptionAudit?: RedemptionAuditEntry[];
  broadcasts?: Broadcast[];
  ledger?: LedgerEntry[];
  scoopAdjustments?: ScoopAuditEntry[];
  nudges?: AsmNudge[];
  activeAsmId?: string;
  settings?: Settings;
}

function loadPersistedStore(): PersistedStoreState | null {
  if (typeof window === "undefined" || typeof window.localStorage?.getItem !== "function") {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(STORE_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as PersistedStoreState;
  } catch {
    return null;
  }
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initialPersisted] = useState<PersistedStoreState | null>(() => loadPersistedStore());

  const [baseRegions, setRegions] = useState(() => initialPersisted?.baseRegions ?? initialRegions);
  const [baseUsers, setUsers] = useState(() => initialPersisted?.baseUsers ?? initialUsers);
  const [uploads, setUploads] = useState(() => initialPersisted?.uploads ?? initialUploads);
  const [monthlyData, setMonthlyData] = useState(
    () => initialPersisted?.monthlyData ?? initialMonthlyData,
  );
  const [rewards, setRewards] = useState(() => initialPersisted?.rewards ?? initialRewards);
  const [rules, setRules] = useState(() => initialPersisted?.rules ?? initialRules);
  const [achievementRatios, setAchievementRatios] = useState(
    () => initialPersisted?.achievementRatios ?? initialAchievementRatios,
  );
  const [stoneMilestones, setStoneMilestones] = useState(
    () => initialPersisted?.stoneMilestones ?? initialStoneMilestones,
  );
  const [fullSetBonuses] = useState(initialFullSetBonuses);
  const [seasons, setSeasons] = useState(() => initialPersisted?.seasons ?? initialSeasons);
  const [games, setGames] = useState(() => initialPersisted?.games ?? initialGames);
  const [voucherRedemptions, setVoucherRedemptions] = useState(
    () => initialPersisted?.voucherRedemptions ?? initialVoucherRedemptions,
  );
  const [physicalGifts, setPhysicalGifts] = useState(
    () => initialPersisted?.physicalGifts ?? initialPhysicalGifts,
  );
  const [redemptionAudit, setRedemptionAudit] = useState(
    () => initialPersisted?.redemptionAudit ?? initialRedemptionAudit,
  );
  const [broadcasts, setBroadcasts] = useState(
    () => initialPersisted?.broadcasts ?? initialBroadcasts,
  );
  const [ledger, setLedger] = useState(() => initialPersisted?.ledger ?? initialLedger);
  const [scoopAdjustments, setScoopAdjustments] = useState(
    () => initialPersisted?.scoopAdjustments ?? initialScoopAdjustments,
  );
  const [nudges, setNudges] = useState(() => initialPersisted?.nudges ?? initialNudges);
  const [activeAsmId, setActiveAsmId] = useState(() => initialPersisted?.activeAsmId ?? "u-asm-6");
  const [settings, setSettings] = useState(() => initialPersisted?.settings ?? initialSettings);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.localStorage?.setItem !== "function") {
      return;
    }
    try {
      const payload: PersistedStoreState = {
        baseRegions,
        baseUsers,
        uploads,
        monthlyData,
        rewards,
        rules,
        achievementRatios,
        stoneMilestones,
        seasons,
        games,
        voucherRedemptions,
        physicalGifts,
        redemptionAudit,
        broadcasts,
        ledger,
        scoopAdjustments,
        nudges,
        activeAsmId,
        settings,
      };
      window.localStorage.setItem(STORE_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors in demo mode
    }
  }, [
    baseRegions,
    baseUsers,
    uploads,
    monthlyData,
    rewards,
    rules,
    achievementRatios,
    stoneMilestones,
    seasons,
    games,
    voucherRedemptions,
    physicalGifts,
    redemptionAudit,
    broadcasts,
    ledger,
    scoopAdjustments,
    nudges,
    activeAsmId,
    settings,
  ]);

  const resetDemoData = useCallback(() => {
    if (typeof window !== "undefined" && typeof window.localStorage?.removeItem === "function") {
      window.localStorage.removeItem(STORE_STORAGE_KEY);
    }
    setRegions(initialRegions);
    setUsers(initialUsers);
    setUploads(initialUploads);
    setMonthlyData(initialMonthlyData);
    setRewards(initialRewards);
    setRules(initialRules);
    setAchievementRatios(initialAchievementRatios);
    setStoneMilestones(initialStoneMilestones);
    setSeasons(initialSeasons);
    setGames(initialGames);
    setVoucherRedemptions(initialVoucherRedemptions);
    setPhysicalGifts(initialPhysicalGifts);
    setRedemptionAudit(initialRedemptionAudit);
    setBroadcasts(initialBroadcasts);
    setLedger(initialLedger);
    setScoopAdjustments(initialScoopAdjustments);
    setNudges(initialNudges);
    setActiveAsmId("u-asm-6");
    setSettings(initialSettings);
  }, []);

  const users = useMemo(() => {
    const stats = computeUserScoopStats(ledger);
    return baseUsers.map((u) => {
      const s = stats.get(u.id);
      if (!s) return u;
      return {
        ...u,
        scoops: Math.max(0, s.earned - s.redeemed),
      };
    });
  }, [baseUsers, ledger]);

  const regions = useMemo(
    () => computeRegionsFromUsers(baseRegions, users, ledger),
    [baseRegions, users, ledger],
  );
  const monthlyPlacements = useMemo(() => computeMonthlyPlacements(users), [users]);
  const weeklyDecember = useMemo(() => computeWeeklyDecember(users), [users]);
  const monthlyScoops = useMemo(() => computeMonthlyScoops(ledger), [ledger]);
  const redemptionCategories = useMemo(
    () => computeRedemptionCategories(voucherRedemptions, physicalGifts, rewards),
    [voucherRedemptions, physicalGifts, rewards],
  );
  const stonePerformance = useMemo(
    () => computeStonePerformance(users, stoneMilestones, fullSetBonuses),
    [users, stoneMilestones, fullSetBonuses],
  );

  const value = useMemo<Store>(
    () => ({
      regions,
      setRegions,
      monthlyPlacements,
      weeklyDecember,
      monthlyScoops,
      redemptionCategories,
      stonePerformance,
      users,
      setUsers,
      uploads,
      setUploads,
      monthlyData,
      setMonthlyData,
      rewards,
      setRewards,
      rules,
      setRules,
      achievementRatios,
      setAchievementRatios,
      stoneMilestones,
      setStoneMilestones,
      fullSetBonuses,
      seasons,
      setSeasons,
      games,
      setGames,
      voucherRedemptions,
      setVoucherRedemptions,
      physicalGifts,
      setPhysicalGifts,
      redemptionAudit,
      setRedemptionAudit,
      broadcasts,
      setBroadcasts,
      ledger,
      setLedger,
      scoopAdjustments,
      setScoopAdjustments,
      nudges,
      setNudges,
      activeAsmId,
      setActiveAsmId,
      settings,
      setSettings,
      resetDemoData,
    }),
    [
      regions,
      monthlyPlacements,
      weeklyDecember,
      monthlyScoops,
      redemptionCategories,
      stonePerformance,
      users,
      uploads,
      monthlyData,
      rewards,
      rules,
      achievementRatios,
      stoneMilestones,
      fullSetBonuses,
      seasons,
      games,
      voucherRedemptions,
      physicalGifts,
      redemptionAudit,
      broadcasts,
      ledger,
      scoopAdjustments,
      nudges,
      activeAsmId,
      settings,
      resetDemoData,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
