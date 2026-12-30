import {
  createContext,
  useContext,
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
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [baseRegions, setRegions] = useState(initialRegions);
  const [baseUsers, setUsers] = useState(initialUsers);
  const [uploads, setUploads] = useState(initialUploads);
  const [monthlyData, setMonthlyData] = useState(initialMonthlyData);
  const [rewards, setRewards] = useState(initialRewards);
  const [rules, setRules] = useState(initialRules);
  const [achievementRatios, setAchievementRatios] = useState(initialAchievementRatios);
  const [stoneMilestones, setStoneMilestones] = useState(initialStoneMilestones);
  const [fullSetBonuses] = useState(initialFullSetBonuses);
  const [seasons, setSeasons] = useState(initialSeasons);
  const [games, setGames] = useState(initialGames);
  const [voucherRedemptions, setVoucherRedemptions] = useState(initialVoucherRedemptions);
  const [physicalGifts, setPhysicalGifts] = useState(initialPhysicalGifts);
  const [redemptionAudit, setRedemptionAudit] = useState(initialRedemptionAudit);
  const [broadcasts, setBroadcasts] = useState(initialBroadcasts);
  const [ledger, setLedger] = useState(initialLedger);
  const [scoopAdjustments, setScoopAdjustments] = useState(initialScoopAdjustments);
  const [nudges, setNudges] = useState(initialNudges);
  const [activeAsmId, setActiveAsmId] = useState("u-asm-6");
  const [settings, setSettings] = useState(initialSettings);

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
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
