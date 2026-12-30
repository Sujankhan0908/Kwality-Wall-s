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
      monthTarget += u.monthlyTargets["2026-12"] ?? 0;
      monthPlacements += u.monthlyPlacements["2026-12"] ?? 0;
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
      const isDec = entry.date.startsWith("2026-12");
      if (entry.scoops >= 0) {
        seasonIssued += entry.scoops;
        if (isDec) monthIssued += entry.scoops;
      } else {
        const absScoops = Math.abs(entry.scoops);
        seasonRedeemed += absScoops;
        if (isDec) monthRedeemed += absScoops;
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
  "2026-09": "Sep",
  "2026-10": "Oct",
  "2026-11": "Nov",
  "2026-12": "Dec",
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
  const totalDec = sourceUsers.reduce((sum, u) => sum + (u.monthlyPlacements["2026-12"] ?? 0), 0);
  const w1 = Math.round(totalDec * 0.21);
  const w2 = Math.round(totalDec * 0.26);
  const w3 = Math.round(totalDec * 0.28);
  const w4 = Math.max(0, totalDec - w1 - w2 - w3);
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

function inferCategory(name: string, rewards: Reward[], fallback: string): string {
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
    lower.includes("amazon")
  ) {
    return "Vouchers";
  }
  if (
    lower.includes("watch") ||
    lower.includes("neckband") ||
    lower.includes("earphone") ||
    lower.includes("bluetooth")
  ) {
    return "Electronics";
  }
  if (lower.includes("mixer") || lower.includes("flask") || lower.includes("tiffin")) {
    return "Lifestyle";
  }
  return fallback;
}

export function computeRedemptionCategories(
  vouchers: VoucherRedemption[],
  gifts: PhysicalGiftRedemption[],
  rewards: Reward[],
): RedemptionCategoryPoint[] {
  const counts = new Map<string, { count: number; scoops: number }>();
  for (const cat of REWARD_CATEGORIES) {
    counts.set(cat, { count: 0, scoops: 0 });
  }

  for (const v of vouchers) {
    const cat = inferCategory(v.voucherName, rewards, "Vouchers");
    const cur = counts.get(cat) ?? { count: 0, scoops: 0 };
    counts.set(cat, { count: cur.count + 1, scoops: cur.scoops + v.baseScoops });
  }
  for (const g of gifts) {
    const cat = inferCategory(g.giftName, rewards, "Merchandise");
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
