import {
  REWARD_CATEGORIES,
  TRACKED_MONTH_KEYS,
  type FullSetBonus,
  type LedgerEntry,
  type Period,
  type PeriodStat,
  type PhysicalGiftRedemption,
  type Region,
  type Reward,
  type RewardCategory,
  type SeasonConfig,
  type StoneMilestone,
  type StonePerformanceRow,
  type TeamUser,
  type TrackedMonthKey,
  type VoucherRedemption,
} from "./mock-data";

export function sumStats(regions: Region[], period: Period): PeriodStat {
  return regions.reduce<PeriodStat>(
    (total, region) => {
      const stat = region[period];
      return {
        target: total.target + stat.target,
        placements: total.placements + stat.placements,
        scoopsIssued: total.scoopsIssued + stat.scoopsIssued,
        scoopsRedeemed: total.scoopsRedeemed + stat.scoopsRedeemed,
      };
    },
    { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  );
}

/**
 * Returns direct subordinates based on `reportsTo` (empCode).
 */
export function getDirectSubordinates(manager: TeamUser, allUsers: TeamUser[]): TeamUser[] {
  return allUsers.filter((u) => u.reportsTo === manager.empCode);
}

/**
 * Computes hierarchical target & placement totals for a user.
 * - RSSM: own monthlyTargets / monthlyPlacements.
 * - BDA / CSO / SE / CSE: rolled up from direct subordinates (`reportsTo`),
 *   falling back to own numbers only if they have no subordinates yet.
 */
export function getUserRollup(
  user: TeamUser,
  allUsers: TeamUser[],
  monthKey?: TrackedMonthKey,
  visited = new Set<string>(),
): { target: number; placements: number; subordinateCount: number } {
  if (visited.has(user.empCode)) {
    return { target: 0, placements: 0, subordinateCount: 0 };
  }
  const nextVisited = new Set(visited);
  nextVisited.add(user.empCode);

  const direct = getDirectSubordinates(user, allUsers);
  if (
    (user.role === "BDA" ||
      user.role === "CSO / SE / CSE" ||
      user.role === "ASM" ||
      user.role === "RSM") &&
    direct.length > 0
  ) {
    let target = 0;
    let placements = 0;
    for (const sub of direct) {
      const subRollup = getUserRollup(sub, allUsers, monthKey, nextVisited);
      target += subRollup.target;
      placements += subRollup.placements;
    }
    return { target, placements, subordinateCount: direct.length };
  }

  if (monthKey) {
    return {
      target: user.monthlyTargets[monthKey] ?? 0,
      placements: user.monthlyPlacements[monthKey] ?? 0,
      subordinateCount: 0,
    };
  }

  let target = 0;
  let placements = 0;
  for (const mk of TRACKED_MONTH_KEYS) {
    target += user.monthlyTargets[mk] ?? 0;
    placements += user.monthlyPlacements[mk] ?? 0;
  }
  return { target, placements, subordinateCount: 0 };
}

/**
 * Leaf field users for non-duplicated regional / company-wide placement totals:
 * all RSSMs, plus any BDA or CSO/SE/CSE who has zero direct subordinates.
 */
export function getLeafFieldUsers(users: TeamUser[]): TeamUser[] {
  const managerCodesWithSubs = new Set(
    users.map((u) => u.reportsTo).filter((code): code is string => Boolean(code)),
  );
  return users.filter((u) => {
    if (u.role === "RSSM") return true;
    if ((u.role === "BDA" || u.role === "CSO / SE / CSE") && !managerCodesWithSubs.has(u.empCode)) {
      return true;
    }
    return false;
  });
}

export function computeRegionsFromUsers(
  baseRegions: Region[],
  users: TeamUser[],
  ledger: LedgerEntry[],
): Region[] {
  const leafUsers = getLeafFieldUsers(users);

  return baseRegions.map((region) => {
    const regionUsers = users.filter((u) => u.region === region.name);
    const regionLeafs = leafUsers.filter((u) => u.region === region.name);
    const asms = regionUsers.filter((u) => u.role === "ASM").length;
    const fieldUsers = regionUsers.filter(
      (u) => u.role === "RSSM" || u.role === "BDA" || u.role === "CSO / SE / CSE",
    ).length;

    let monthTarget = 0;
    let monthPlacements = 0;
    let seasonTarget = 0;
    let seasonPlacements = 0;

    for (const u of regionLeafs) {
      monthTarget += u.monthlyTargets["2027-04"] ?? 0;
      monthPlacements += u.monthlyPlacements["2027-04"] ?? 0;
      for (const mk of TRACKED_MONTH_KEYS) {
        seasonTarget += u.monthlyTargets[mk] ?? 0;
        seasonPlacements += u.monthlyPlacements[mk] ?? 0;
      }
    }

    let monthIssued = 0;
    let monthRedeemed = 0;
    let seasonIssued = 0;
    let seasonRedeemed = 0;

    for (const entry of ledger) {
      if (entry.status !== "Completed" || entry.region !== region.name) continue;
      const isLatestMonth = entry.date.startsWith("2027-04");
      if (entry.scoops >= 0) {
        seasonIssued += entry.scoops;
        if (isLatestMonth) monthIssued += entry.scoops;
      } else {
        const absScoops = Math.abs(entry.scoops);
        seasonRedeemed += absScoops;
        if (isLatestMonth) monthRedeemed += absScoops;
      }
    }

    return {
      ...region,
      asms,
      fieldUsers,
      december: {
        target: monthTarget,
        placements: monthPlacements,
        scoopsIssued: monthIssued,
        scoopsRedeemed: monthRedeemed,
      },
      season: {
        target: seasonTarget,
        placements: seasonPlacements,
        scoopsIssued: seasonIssued,
        scoopsRedeemed: seasonRedeemed,
      },
    };
  });
}

const MONTH_LABELS: Record<TrackedMonthKey, string> = {
  "2027-01": "Jan",
  "2027-02": "Feb",
  "2027-03": "Mar",
  "2027-04": "Apr",
};

export interface MonthlyPlacementPoint {
  monthKey: TrackedMonthKey;
  month: string;
  target: number;
  placements: number;
}

export function computeMonthlyPlacements(users: TeamUser[]): MonthlyPlacementPoint[] {
  const leafUsers = getLeafFieldUsers(users);
  return TRACKED_MONTH_KEYS.map((mk) => {
    let target = 0;
    let placements = 0;
    for (const u of leafUsers) {
      target += u.monthlyTargets[mk] ?? 0;
      placements += u.monthlyPlacements[mk] ?? 0;
    }
    return {
      monthKey: mk,
      month: MONTH_LABELS[mk],
      target,
      placements,
    };
  });
}

export interface WeeklyPlacementPoint {
  week: string;
  placements: number;
}

export function computeWeeklyDecember(users: TeamUser[]): WeeklyPlacementPoint[] {
  const leafUsers = getLeafFieldUsers(users);
  const sourceUsers = leafUsers.length > 0 ? leafUsers : users;
  const totalLatest = sourceUsers.reduce(
    (sum, u) => sum + (u.monthlyPlacements["2027-04"] ?? u.placed ?? 0),
    0,
  );
  const w1 = Math.round(totalLatest * 0.21);
  const w2 = Math.round(totalLatest * 0.26);
  const w3 = Math.round(totalLatest * 0.28);
  const w4 = Math.max(0, totalLatest - w1 - w2 - w3);
  return [
    { week: "Wk 1", placements: w1 },
    { week: "Wk 2", placements: w2 },
    { week: "Wk 3", placements: w3 },
    { week: "Wk 4", placements: w4 },
  ];
}

export interface MonthlyScoopPoint {
  month: string;
  issued: number;
  redeemed: number;
}

export function computeMonthlyScoops(ledger: LedgerEntry[]): MonthlyScoopPoint[] {
  return TRACKED_MONTH_KEYS.map((mk) => {
    let issued = 0;
    let redeemed = 0;
    for (const entry of ledger) {
      if (entry.status !== "Completed" || !entry.date.startsWith(mk)) continue;
      if (entry.scoops >= 0) issued += entry.scoops;
      else redeemed += Math.abs(entry.scoops);
    }
    return {
      month: MONTH_LABELS[mk],
      issued,
      redeemed,
    };
  });
}

export interface RedemptionCategoryPoint {
  category: string;
  count: number;
  scoops: number;
  share: number;
}

function inferCategory(name: string, rewards: Reward[], fallback: RewardCategory): RewardCategory {
  const lower = name.toLowerCase();
  const matched = rewards.find((r) => {
    const rLower = r.name.toLowerCase();
    return lower.includes(rLower) || rLower.includes(lower.split(" ")[0] ?? "");
  });
  if (matched) return matched.category;
  if (
    lower.includes("voucher") ||
    lower.includes("gift card") ||
    lower.includes("swiggy") ||
    lower.includes("zomato") ||
    lower.includes("amazon") ||
    lower.includes("pvr")
  ) {
    return "Voucher";
  }
  return fallback;
}

export function computeRedemptionCategories(
  vouchers: VoucherRedemption[],
  gifts: PhysicalGiftRedemption[],
  rewards: Reward[],
): RedemptionCategoryPoint[] {
  const counts = new Map<RewardCategory, { count: number; scoops: number }>();
  for (const cat of REWARD_CATEGORIES) {
    counts.set(cat, { count: 0, scoops: 0 });
  }

  for (const v of vouchers) {
    const cat = inferCategory(v.voucherName, rewards, "Voucher");
    const cur = counts.get(cat) ?? { count: 0, scoops: 0 };
    counts.set(cat, { count: cur.count + 1, scoops: cur.scoops + v.baseScoops });
  }
  for (const g of gifts) {
    const cat = inferCategory(g.giftName, rewards, "Physical gift");
    const cur = counts.get(cat) ?? { count: 0, scoops: 0 };
    counts.set(cat, { count: cur.count + 1, scoops: cur.scoops + g.baseScoops });
  }

  const totalScoops = Array.from(counts.values()).reduce((s, v) => s + v.scoops, 0);
  return Array.from(counts.entries())
    .map(([category, v]) => ({
      category,
      count: v.count,
      scoops: v.scoops,
      share: totalScoops > 0 ? Math.round((v.scoops / totalScoops) * 100) : 0,
    }))
    .filter((row) => row.count > 0 || row.scoops > 0)
    .sort((a, b) => b.scoops - a.scoops);
}

export function computeUserScoopStats(
  ledger: LedgerEntry[],
): Map<string, { earned: number; redeemed: number }> {
  const map = new Map<string, { earned: number; redeemed: number }>();
  for (const entry of ledger) {
    if (entry.status !== "Completed") continue;
    const cur = map.get(entry.userId) ?? { earned: 0, redeemed: 0 };
    if (entry.scoops >= 0) {
      cur.earned += entry.scoops;
    } else {
      cur.redeemed += Math.abs(entry.scoops);
    }
    map.set(entry.userId, cur);
  }
  return map;
}

const STONE_NAMES = ["Topaz", "Emerald", "Sapphire"] as const;

export function computeStonePerformance(
  users: TeamUser[],
  stoneMilestones: StoneMilestone[],
  fullSetBonuses: FullSetBonus[],
): StonePerformanceRow[] {
  const levels: Array<"RSSM" | "BDA" | "CSO / SE / CSE"> = ["RSSM", "BDA", "CSO / SE / CSE"];
  const rows: StonePerformanceRow[] = [];
  let idx = 1;

  for (const role of levels) {
    const roleUsers = users.filter((u) => u.role === role);
    const fullSetBonusScoops = fullSetBonuses.find((b) => b.levelLabel === role)?.scoops ?? 0;
    const fullSetCompletions = roleUsers.filter((u) => (u.stonesUnlocked ?? 0) >= 3).length;
    const levelMilestones = stoneMilestones.filter((m) => m.level === role);

    STONE_NAMES.forEach((stoneName, stoneIdx) => {
      const stoneNum = stoneIdx + 1;
      const milestone = levelMilestones[stoneIdx];
      const unlockedCount = roleUsers.filter((u) => {
        const stones = u.stonesUnlocked ?? 0;
        if (milestone) {
          const rollup = getUserRollup(u, users);
          return rollup.placements >= milestone.placementThreshold || stones >= stoneNum;
        }
        return stones >= stoneNum;
      }).length;

      rows.push({
        id: `st-${idx++}`,
        role,
        stoneName,
        employeesUnlocked: unlockedCount,
        fullSetCompletions,
        additionalFullSetScoopsAwarded: fullSetCompletions * fullSetBonusScoops,
      });
    });
  }

  return rows;
}

const FULL_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const SHORT_MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export function formatMonthKeyLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const year = match[1]!;
  const monthIdx = Number(match[2]) - 1;
  const monthName = FULL_MONTH_NAMES[monthIdx] ?? monthKey;
  return `${monthName} ${year}`;
}

export function formatMonthShortLabel(monthKey: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(monthKey);
  if (!match) return monthKey;
  const year = match[1]!;
  const monthIdx = Number(match[2]) - 1;
  const shortName = SHORT_MONTH_NAMES[monthIdx] ?? monthKey;
  return `${shortName} ${year.slice(-2)}`;
}

export function seasonDateBounds(months: string[]): { startDate: string; endDate: string } {
  const sorted = [...months].sort();
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) return { startDate: "—", endDate: "—" };
  const lastMatch = /^(\d{4})-(\d{2})$/.exec(last);
  const lastDay = lastMatch
    ? new Date(Number(lastMatch[1]), Number(lastMatch[2]), 0).getDate()
    : 30;
  return {
    startDate: `${first}-01`,
    endDate: `${last}-${String(lastDay).padStart(2, "0")}`,
  };
}

export interface OverviewPeriodOption {
  value: string;
  label: string;
  kind: "season" | "month";
  seasonId: string;
  months: string[];
}

export function computeSeasonStatus(
  months: string[],
  now: Date = new Date(),
): SeasonConfig["status"] {
  const curMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  if (months.includes(curMonth)) return "Active";
  if (months.length > 0 && months.every((m) => m > curMonth)) return "Upcoming";
  if (months.length > 0 && months.every((m) => m < curMonth)) return "Completed";
  return months.some((m) => m >= curMonth) ? "Upcoming" : "Completed";
}

export function seasonHasData(season: SeasonConfig, users: TeamUser[]): boolean {
  if (season.months.length === 0) return false;
  return users.some((u) =>
    season.months.some(
      (mk) => (u.monthlyTargets[mk] ?? 0) > 0 || (u.monthlyPlacements[mk] ?? 0) > 0,
    ),
  );
}

export function buildPeriodOptionsFromSeasons(seasons: SeasonConfig[]): OverviewPeriodOption[] {
  const options: OverviewPeriodOption[] = [];
  const seenMonths = new Set<string>();

  for (const season of seasons) {
    options.push({
      value: `season:${season.id}`,
      label: season.name,
      kind: "season",
      seasonId: season.id,
      months: [...season.months],
    });
    for (const mk of season.months) {
      if (seenMonths.has(mk)) continue;
      seenMonths.add(mk);
      options.push({
        value: mk,
        label: formatMonthKeyLabel(mk),
        kind: "month",
        seasonId: season.id,
        months: [mk],
      });
    }
  }

  return options;
}

export interface RegionalPeriodRow {
  id: string;
  name: string;
  stat: PeriodStat;
}

export function computePeriodOverview(params: {
  regions: Region[];
  users: TeamUser[];
  ledger: LedgerEntry[];
  seasons: SeasonConfig[];
  periodValue?: string | undefined;
  selectedRegionId?: string | undefined;
}) {
  const { regions, users, ledger, seasons, periodValue, selectedRegionId } = params;
  const periodOptions = buildPeriodOptionsFromSeasons(seasons);
  const defaultOption =
    periodOptions.find((o) => {
      const s = seasons.find((sec) => sec.id === o.seasonId);
      return o.kind === "season" && s?.status === "Active";
    }) ?? periodOptions[0];

  const selectedOption = periodOptions.find((o) => o.value === periodValue) ?? defaultOption;

  const activeSeason =
    seasons.find((s) => s.id === selectedOption?.seasonId) ??
    seasons.find((s) => s.status === "Active") ??
    seasons[0];

  const monthsToAggregate = selectedOption?.months ?? [];
  const monthsSet = new Set(monthsToAggregate);
  const seasonMonthsSet = new Set(activeSeason?.months ?? monthsToAggregate);

  const selectedRegion = regions.find((r) => r.id === selectedRegionId);
  const leafUsers = getLeafFieldUsers(users);

  const sumForMonths = (regionName: string, targetMonths: Set<string>): PeriodStat => {
    const regionLeafs = leafUsers.filter((u) => u.region === regionName);
    let target = 0;
    let placements = 0;
    for (const u of regionLeafs) {
      for (const mk of targetMonths) {
        target += u.monthlyTargets[mk] ?? 0;
        placements += u.monthlyPlacements[mk] ?? 0;
      }
    }

    let scoopsIssued = 0;
    let scoopsRedeemed = 0;
    for (const entry of ledger) {
      if (entry.status !== "Completed" || entry.region !== regionName) continue;
      const entryMonth = entry.date.slice(0, 7);
      if (!targetMonths.has(entryMonth)) continue;
      if (entry.scoops >= 0) scoopsIssued += entry.scoops;
      else scoopsRedeemed += Math.abs(entry.scoops);
    }

    return { target, placements, scoopsIssued, scoopsRedeemed };
  };

  const regionalRows: RegionalPeriodRow[] = regions.map((r) => ({
    id: r.id,
    name: r.name,
    stat: sumForMonths(r.name, monthsSet),
  }));

  const scopedRows = selectedRegion
    ? regionalRows.filter((row) => row.id === selectedRegion.id)
    : regionalRows;

  const stat = scopedRows.reduce<PeriodStat>(
    (acc, row) => ({
      target: acc.target + row.stat.target,
      placements: acc.placements + row.stat.placements,
      scoopsIssued: acc.scoopsIssued + row.stat.scoopsIssued,
      scoopsRedeemed: acc.scoopsRedeemed + row.stat.scoopsRedeemed,
    }),
    { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  );

  const seasonRegions = selectedRegion ? [selectedRegion] : regions;
  const seasonStats = seasonRegions.reduce<PeriodStat>(
    (acc, r) => {
      const s = sumForMonths(r.name, seasonMonthsSet);
      return {
        target: acc.target + s.target,
        placements: acc.placements + s.placements,
        scoopsIssued: acc.scoopsIssued + s.scoopsIssued,
        scoopsRedeemed: acc.scoopsRedeemed + s.scoopsRedeemed,
      };
    },
    { target: 0, placements: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  );

  const scopedUsers = selectedRegion
    ? users.filter((u) => u.region === selectedRegion.name)
    : users;
  const scopedLeafs = getLeafFieldUsers(scopedUsers);

  const placementTrend = monthsToAggregate.map((mk) => {
    let plan = 0;
    let actual = 0;
    for (const u of scopedLeafs) {
      plan += u.monthlyTargets[mk] ?? 0;
      actual += u.monthlyPlacements[mk] ?? 0;
    }
    return {
      month: formatMonthShortLabel(mk),
      plan,
      actual,
    };
  });

  const scoopsTrend = monthsToAggregate.map((mk) => {
    let issued = 0;
    let redeemed = 0;
    for (const entry of ledger) {
      if (entry.status !== "Completed") continue;
      if (selectedRegion && entry.region !== selectedRegion.name) continue;
      if (!entry.date.startsWith(mk)) continue;
      if (entry.scoops >= 0) issued += entry.scoops;
      else redeemed += Math.abs(entry.scoops);
    }
    return {
      month: formatMonthShortLabel(mk),
      issued,
      redeemed,
    };
  });

  const bounds = seasonDateBounds(activeSeason?.months ?? []);

  return {
    periodOptions,
    selectedOption,
    activeSeason,
    seasonBounds: bounds,
    regionalRows,
    scopedRows,
    scopedUsers,
    stat,
    seasonStats,
    placementTrend,
    scoopsTrend,
  };
}
