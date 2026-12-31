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
  computeSeasonStatus,
  computeStonePerformance,
  computeUserScoopStats,
  computeWeeklyDecember,
  type MonthlyPlacementPoint,
  type MonthlyScoopPoint,
  type RedemptionCategoryPoint,
  type WeeklyPlacementPoint,
} from "./metrics";
import { scoopsToRupees } from "./format";
import {
  calculateTdsScoops,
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
  initialVoucherCodes,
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
  type VoucherCode,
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
  voucherCodes: VoucherCode[];
  setVoucherCodes: Setter<VoucherCode[]>;
  redeemVoucherReward: (params: {
    userId: string;
    rewardId: string;
    redemptionDate?: string;
  }) => { ok: true; redemption: VoucherRedemption } | { ok: false; error: string };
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

export const STORE_STORAGE_KEY = "scoop-club-store-state-v4";

interface PersistedStoreState {
  baseRegions?: Region[];
  baseUsers?: TeamUser[];
  uploads?: UploadRecord[];
  monthlyData?: Record<string, MonthlyDataSummary>;
  rewards?: Reward[];
  voucherCodes?: VoucherCode[];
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
  const [baseRewards, setRewards] = useState(() => initialPersisted?.rewards ?? initialRewards);
  const [voucherCodes, setVoucherCodes] = useState(
    () => initialPersisted?.voucherCodes ?? initialVoucherCodes,
  );
  const [rules, setRules] = useState(() => initialPersisted?.rules ?? initialRules);
  const [achievementRatios, setAchievementRatios] = useState(
    () => initialPersisted?.achievementRatios ?? initialAchievementRatios,
  );
  const [stoneMilestones, setStoneMilestones] = useState(
    () => initialPersisted?.stoneMilestones ?? initialStoneMilestones,
  );
  const [fullSetBonuses] = useState(initialFullSetBonuses);
  const [baseSeasons, setSeasons] = useState(() => initialPersisted?.seasons ?? initialSeasons);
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
        rewards: baseRewards,
        voucherCodes,
        rules,
        achievementRatios,
        stoneMilestones,
        seasons: baseSeasons,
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
    baseRewards,
    voucherCodes,
    rules,
    achievementRatios,
    stoneMilestones,
    baseSeasons,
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
    setVoucherCodes(initialVoucherCodes);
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

  const dataAsOfDate = useMemo(() => {
    const latestUpload = uploads.find(
      (u) => u.status !== "Failed" && /^\d{4}-\d{2}$/.test(u.monthKey),
    );
    return latestUpload
      ? new Date(`${latestUpload.monthKey}-14T12:00:00`)
      : new Date("2027-04-14T12:00:00");
  }, [uploads]);

  const seasons = useMemo(
    () =>
      baseSeasons.map((s) => ({
        ...s,
        status: computeSeasonStatus(s.months, dataAsOfDate),
      })),
    [baseSeasons, dataAsOfDate],
  );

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

  const rewards = useMemo(() => {
    const unusedByReward = new Map<string, number>();
    for (const vc of voucherCodes) {
      if (vc.status === "Unused") {
        unusedByReward.set(vc.rewardId, (unusedByReward.get(vc.rewardId) ?? 0) + 1);
      }
    }
    return baseRewards.map((r) =>
      r.category === "Voucher" ? { ...r, stock: unusedByReward.get(r.id) ?? 0 } : r,
    );
  }, [baseRewards, voucherCodes]);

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

  const redeemVoucherReward = useCallback(
    (params: { userId: string; rewardId: string; redemptionDate?: string }) => {
      const today = params.redemptionDate ?? new Date().toISOString().slice(0, 10);
      const user = users.find((u) => u.id === params.userId);
      const reward = rewards.find((r) => r.id === params.rewardId && r.category === "Voucher");
      if (!user) return { ok: false as const, error: "Employee not found." };
      if (!reward) return { ok: false as const, error: "Voucher reward not found." };
      const nextCode = voucherCodes.find(
        (vc) =>
          vc.rewardId === reward.id &&
          vc.status === "Unused" &&
          (!vc.expiryDate || vc.expiryDate >= today),
      );
      if (!nextCode) {
        return { ok: false as const, error: `No unused codes available for ${reward.name}.` };
      }

      const tdsScoops = calculateTdsScoops(reward.scoops, settings.tdsPercent);
      const totalScoopsDeducted = reward.scoops + tdsScoops;
      const redemptionId = `VCH-${Date.now().toString().slice(-4)}-${voucherRedemptions.length + 1}`;
      const valueInr = scoopsToRupees(reward.scoops, settings.scoopsPerRupee);

      const newRedemption: VoucherRedemption = {
        id: redemptionId,
        userId: user.id,
        userName: user.name,
        empCode: user.empCode,
        voucherName: reward.name,
        voucherValueInr: valueInr,
        baseScoops: reward.scoops,
        tdsScoops,
        totalScoopsDeducted,
        voucherCode: nextCode.code,
        redemptionDate: today,
      };

      setVoucherCodes((prev) =>
        prev.map((vc) =>
          vc.id === nextCode.id
            ? { ...vc, status: "Used", usedByRedemptionId: redemptionId, usedAt: today }
            : vc,
        ),
      );
      setVoucherRedemptions((prev) => [newRedemption, ...prev]);
      setRewards((prev) =>
        prev.map((r) =>
          r.id === reward.id ? { ...r, redeemed: r.redeemed + 1, updatedAt: today } : r,
        ),
      );
      setLedger((prev) => [
        {
          id: `LDG-${Date.now().toString().slice(-4)}-R`,
          userId: user.id,
          user: user.name,
          empCode: user.empCode,
          role: user.role,
          region: user.region,
          date: today,
          type: "Redemption",
          description: `Redeemed ${reward.name}`,
          reference: redemptionId,
          scoops: -reward.scoops,
          status: "Completed",
        },
        ...(tdsScoops > 0
          ? [
              {
                id: `LDG-${Date.now().toString().slice(-4)}-T`,
                userId: user.id,
                user: user.name,
                empCode: user.empCode,
                role: user.role,
                region: user.region,
                date: today,
                type: "TDS" as const,
                description: `${settings.tdsPercent}% TDS on ${reward.name}`,
                reference: `TDS-${redemptionId}`,
                scoops: -tdsScoops,
                status: "Completed" as const,
              },
            ]
          : []),
        ...prev,
      ]);

      return { ok: true as const, redemption: newRedemption };
    },
    [
      users,
      rewards,
      voucherCodes,
      settings.tdsPercent,
      settings.scoopsPerRupee,
      voucherRedemptions.length,
    ],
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
      voucherCodes,
      setVoucherCodes,
      redeemVoucherReward,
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
      voucherCodes,
      redeemVoucherReward,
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
