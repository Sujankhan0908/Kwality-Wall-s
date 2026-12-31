import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BookOpen,
  Coins,
  Flag,
  Gamepad2,
  PackageCheck,
  Scale,
  Target,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  formatCompact,
  formatDisplayDate,
  formatINR,
  formatNumber,
  formatScoopRate,
  percent,
  scoopsToRupees,
} from "@/lib/format";
import { computePeriodOverview, getUserRollup } from "@/lib/metrics";
import {
  calculateTdsScoops,
  GAME_TYPES,
  LEDGER_TYPES,
  ROLES,
  type GameSchedule,
  type LedgerEntry,
  type LedgerType,
  type TeamUser,
  type TrackedMonthKey,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import {
  achievementTone,
  StatusBadge,
  toneTextClass,
  type Tone,
} from "@/shared/components/status-badge";

export type ReportSlug =
  | "targets-vs-achievement"
  | "scoops-earned"
  | "scoop-ledger"
  | "redeemed-and-unredeemed"
  | "redemption-status"
  | "engagement-games";

export interface ReportDefinition {
  slug: ReportSlug;
  title: string;
  description: string;
  icon: LucideIcon;
  tintClass: string;
}

export const REPORT_DEFINITIONS: readonly ReportDefinition[] = [
  {
    slug: "targets-vs-achievement",
    title: "Targets vs Achievement",
    description: "Targets, placements and % by person, role, region and month or season.",
    icon: Target,
    tintClass: "bg-rose-50 text-primary",
  },
  {
    slug: "scoops-earned",
    title: "Scoops Earned",
    description: "Placement credits, Stone and game Scoops by person, role and region.",
    icon: Coins,
    tintClass: "bg-amber-50 text-amber-600",
  },
  {
    slug: "scoop-ledger",
    title: "Scoop Ledger",
    description:
      "Every credit and debit per person (placement credit, Stone, game, redemption, TDS), searchable by employee code.",
    icon: BookOpen,
    tintClass: "bg-sky-50 text-sky-600",
  },
  {
    slug: "redeemed-and-unredeemed",
    title: "Redeemed and Unredeemed Scoops",
    description: "Redeemed, outstanding and value at 1 Scoop = ₹1, by region and role.",
    icon: Wallet,
    tintClass: "bg-violet-50 text-violet-600",
  },
  {
    slug: "redemption-status",
    title: "Redemption Status",
    description: "Voucher issue log and physical gift requests with status and tracking number.",
    icon: PackageCheck,
    tintClass: "bg-emerald-50 text-emerald-600",
  },
  {
    slug: "engagement-games",
    title: "Engagement Games",
    description: "Plays and Scoops given out per game day and per outcome.",
    icon: Gamepad2,
    tintClass: "bg-indigo-50 text-indigo-600",
  },
] as const;

export function ReportsPage() {
  const { settings } = useStore();

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-card p-5 shadow-card">
        <h1 className="text-2xl font-bold tracking-tight">Reports</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a report to view and export programme data.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {REPORT_DEFINITIONS.map((report) => {
          const desc =
            report.slug === "redeemed-and-unredeemed"
              ? `Redeemed, outstanding and value at ${formatScoopRate(settings.scoopsPerRupee)}, by region and role.`
              : report.description;
          return (
            <Link
              key={report.slug}
              to="/reports/$slug"
              params={{ slug: report.slug }}
              className="group flex items-center gap-4 rounded-xl border bg-card p-4 shadow-card transition-all hover:border-primary/50 hover:shadow-raised focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span
                className={cn(
                  "inline-flex size-11 shrink-0 items-center justify-center rounded-lg",
                  report.tintClass,
                )}
                aria-hidden="true"
              >
                <report.icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold tracking-tight text-foreground group-hover:text-primary">
                  {report.title}
                </h2>
                <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{desc}</p>
              </div>
              <ArrowRight
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden="true"
              />
            </Link>
          );
        })}
      </div>
    </div>
  );
}

const ledgerTypeTone: Record<LedgerType, Tone> = {
  "Placement credit": "info",
  "Scoop Stone": "success",
  Game: "info",
  Redemption: "warning",
  TDS: "danger",
  "Manual adjustment": "neutral",
};

interface TargetVsAchievementRow {
  user: TeamUser;
  target: number;
  actual: number;
  achievement: number;
}

interface ScoopsEarnedRow {
  user: TeamUser;
  placementCredits: number;
  stoneScoops: number;
  gameScoops: number;
  totalEarned: number;
}

interface RedeemedUnredeemedRow {
  id: string;
  region: string;
  role: string;
  earned: number;
  redeemed: number;
  outstanding: number;
  valueInr: number;
}

interface RedemptionSummaryRow {
  id: string;
  region: string;
  vouchers: number;
  requested: number;
  dispatched: number;
  delivered: number;
  scoopsRedeemed: number;
  tdsScoops: number;
  totalInclTds: number;
}

interface GameOutcomeRow {
  id: string;
  date: string;
  gameType: string;
  outcomeLabel: string;
  winningRatio: number;
  prizeScoops: number;
  estimatedPlays: number;
  estimatedScoopsGiven: number;
}

export function ReportDetailPage({ slug }: { slug: string }) {
  const report = REPORT_DEFINITIONS.find((r) => r.slug === slug);

  const { regions, users, ledger, seasons, voucherRedemptions, physicalGifts, games, settings } =
    useStore();

  const [periodValue, setPeriodValue] = useState<string | undefined>(undefined);
  const [regionFilter, setRegionFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [txTypeFilter, setTxTypeFilter] = useState("all");
  const [gameTypeFilter, setGameTypeFilter] = useState("all");
  const [gameViewMode, setGameViewMode] = useState<"per-day" | "per-outcome">("per-day");

  const { periodOptions, selectedOption, activeSeason } = computePeriodOverview({
    regions,
    users,
    ledger,
    seasons,
    periodValue,
  });

  const periodFilter = selectedOption?.value ?? "";
  const periodLabel = selectedOption?.label ?? activeSeason?.name ?? "Season";
  const periodSlug = periodFilter.replace(/[:\s]+/g, "-").toLowerCase();
  const monthsSet = useMemo(() => new Set(selectedOption?.months ?? []), [selectedOption?.months]);
  const selectedMonths = useMemo(() => selectedOption?.months ?? [], [selectedOption?.months]);

  const userById = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);

  // 1. Targets vs Achievement
  const targetRows = useMemo<TargetVsAchievementRow[]>(() => {
    return users
      .filter(
        (u) =>
          (regionFilter === "all" || u.region === regionFilter) &&
          (roleFilter === "all" || u.role === roleFilter),
      )
      .map((user) => {
        let target = 0;
        let actual = 0;
        for (const mk of selectedMonths) {
          const rollup = getUserRollup(user, users, mk as TrackedMonthKey);
          target += rollup.target;
          actual += rollup.placements;
        }
        return {
          user,
          target,
          actual,
          achievement: target > 0 ? percent(actual, target) : 0,
        };
      });
  }, [users, regionFilter, roleFilter, selectedMonths]);

  // 2. Scoops Earned
  const scoopsEarnedRows = useMemo<ScoopsEarnedRow[]>(() => {
    const byUser = new Map<
      string,
      { placementCredits: number; stoneScoops: number; gameScoops: number }
    >();
    for (const entry of ledger) {
      if (entry.status !== "Completed" || entry.scoops <= 0) continue;
      if (monthsSet.size > 0 && !monthsSet.has(entry.date.slice(0, 7))) continue;
      const cur = byUser.get(entry.userId) ?? {
        placementCredits: 0,
        stoneScoops: 0,
        gameScoops: 0,
      };
      if (entry.type === "Placement credit") cur.placementCredits += entry.scoops;
      else if (entry.type === "Scoop Stone") cur.stoneScoops += entry.scoops;
      else if (entry.type === "Game") cur.gameScoops += entry.scoops;
      byUser.set(entry.userId, cur);
    }

    return users
      .filter(
        (u) =>
          (regionFilter === "all" || u.region === regionFilter) &&
          (roleFilter === "all" || u.role === roleFilter),
      )
      .map((user) => {
        const s = byUser.get(user.id) ?? {
          placementCredits: 0,
          stoneScoops: 0,
          gameScoops: 0,
        };
        return {
          user,
          placementCredits: s.placementCredits,
          stoneScoops: s.stoneScoops,
          gameScoops: s.gameScoops,
          totalEarned: s.placementCredits + s.stoneScoops + s.gameScoops,
        };
      });
  }, [users, ledger, monthsSet, regionFilter, roleFilter]);

  // 3. Scoop Ledger
  const ledgerRows = useMemo(() => {
    return ledger.filter((tx) => {
      if (monthsSet.size > 0 && !monthsSet.has(tx.date.slice(0, 7))) return false;
      if (regionFilter !== "all" && tx.region !== regionFilter) return false;
      if (roleFilter !== "all" && tx.role !== roleFilter) return false;
      if (txTypeFilter !== "all" && tx.type !== txTypeFilter) return false;
      return true;
    });
  }, [ledger, monthsSet, regionFilter, roleFilter, txTypeFilter]);

  // 4. Redeemed and Unredeemed Scoops (by region and role)
  const redeemedUnredeemedRows = useMemo<RedeemedUnredeemedRow[]>(() => {
    const map = new Map<
      string,
      { region: string; role: string; earned: number; redeemed: number }
    >();
    for (const entry of ledger) {
      if (entry.status !== "Completed") continue;
      if (monthsSet.size > 0 && !monthsSet.has(entry.date.slice(0, 7))) continue;
      if (regionFilter !== "all" && entry.region !== regionFilter) continue;
      if (roleFilter !== "all" && entry.role !== roleFilter) continue;
      const key = `${entry.region}|${entry.role}`;
      const cur = map.get(key) ?? {
        region: entry.region,
        role: entry.role,
        earned: 0,
        redeemed: 0,
      };
      if (entry.scoops >= 0) cur.earned += entry.scoops;
      else if (entry.type === "Redemption" || entry.type === "TDS") {
        cur.redeemed += Math.abs(entry.scoops);
      }
      map.set(key, cur);
    }

    return Array.from(map.entries())
      .map(([id, row]) => {
        const outstanding = Math.max(0, row.earned - row.redeemed);
        return {
          id,
          region: row.region,
          role: row.role,
          earned: row.earned,
          redeemed: row.redeemed,
          outstanding,
          valueInr: scoopsToRupees(outstanding, settings.scoopsPerRupee),
        };
      })
      .sort((a, b) => b.outstanding - a.outstanding);
  }, [ledger, monthsSet, regionFilter, roleFilter, settings.scoopsPerRupee]);

  // 5. Redemption Status (Read-only Regional Summary)
  const redemptionSummary = useMemo(() => {
    const byRegion = new Map<string, RedemptionSummaryRow>();
    for (const r of regions) {
      byRegion.set(r.name, {
        id: r.id,
        region: r.name,
        vouchers: 0,
        requested: 0,
        dispatched: 0,
        delivered: 0,
        scoopsRedeemed: 0,
        tdsScoops: 0,
        totalInclTds: 0,
      });
    }

    for (const v of voucherRedemptions) {
      if (monthsSet.size > 0 && !monthsSet.has(v.redemptionDate.slice(0, 7))) continue;
      const u = userById.get(v.userId);
      if (!u) continue;
      if (roleFilter !== "all" && u.role !== roleFilter) continue;
      const row = byRegion.get(u.region);
      if (!row) continue;
      const tds = calculateTdsScoops(v.baseScoops, settings.tdsPercent);
      row.vouchers += 1;
      row.scoopsRedeemed += v.baseScoops;
      row.tdsScoops += tds;
      row.totalInclTds += v.baseScoops + tds;
    }

    for (const g of physicalGifts) {
      if (monthsSet.size > 0 && !monthsSet.has(g.redemptionDate.slice(0, 7))) continue;
      const u = userById.get(g.userId);
      if (!u) continue;
      if (roleFilter !== "all" && u.role !== roleFilter) continue;
      const row = byRegion.get(u.region);
      if (!row) continue;
      const tds = calculateTdsScoops(g.baseScoops, settings.tdsPercent);
      if (g.status === "Placed" || g.status === "Packed") row.requested += 1;
      else if (g.status === "Shipped") row.dispatched += 1;
      else if (g.status === "Delivered") row.delivered += 1;
      row.scoopsRedeemed += g.baseScoops;
      row.tdsScoops += tds;
      row.totalInclTds += g.baseScoops + tds;
    }

    const rows = Array.from(byRegion.values());
    const vouchersIssued = rows.reduce((s, r) => s + r.vouchers, 0);
    const requested = rows.reduce((s, r) => s + r.requested, 0);
    const dispatched = rows.reduce((s, r) => s + r.dispatched, 0);
    const delivered = rows.reduce((s, r) => s + r.delivered, 0);
    const totalGifts = requested + dispatched + delivered;
    const totalRedemptions = vouchersIssued + totalGifts;
    const totalTdsScoops = rows.reduce((s, r) => s + r.tdsScoops, 0);
    const totalInclTds = rows.reduce((s, r) => s + r.totalInclTds, 0);

    return {
      rows,
      vouchersIssued,
      requested,
      dispatched,
      delivered,
      totalGifts,
      totalRedemptions,
      totalTdsScoops,
      totalInclTds,
    };
  }, [
    regions,
    voucherRedemptions,
    physicalGifts,
    monthsSet,
    roleFilter,
    settings.tdsPercent,
    userById,
  ]);

  // 6. Engagement Games
  const scopedGames = useMemo(
    () =>
      games.filter(
        (g) =>
          (monthsSet.size === 0 || monthsSet.has(g.date.slice(0, 7))) &&
          (gameTypeFilter === "all" || g.gameType === gameTypeFilter),
      ),
    [games, monthsSet, gameTypeFilter],
  );

  const gameOutcomeRows = useMemo<GameOutcomeRow[]>(() => {
    const rows: GameOutcomeRow[] = [];
    for (const g of scopedGames) {
      for (const o of g.outcomes) {
        const estPlays = Math.round((g.plays * o.winningRatio) / 100);
        rows.push({
          id: `${g.id}-${o.id}`,
          date: g.date,
          gameType: g.gameType,
          outcomeLabel: o.label,
          winningRatio: o.winningRatio,
          prizeScoops: o.scoops,
          estimatedPlays: estPlays,
          estimatedScoopsGiven: estPlays * o.scoops,
        });
      }
    }
    return rows;
  }, [scopedGames]);

  if (!report) {
    return (
      <SectionCard title="Report not found" description="The requested report does not exist.">
        <Button asChild variant="outline">
          <Link to="/reports">
            <ArrowLeft aria-hidden="true" />
            Back to Reports
          </Link>
        </Button>
      </SectionCard>
    );
  }

  const periodToolbar = (
    <FilterSelect
      label="Period"
      value={periodFilter}
      onChange={setPeriodValue}
      options={periodOptions.map((o) => ({ value: o.value, label: o.label }))}
      className="w-full sm:w-[200px]"
    />
  );

  const regionToolbar = (
    <FilterSelect
      label="Region"
      value={regionFilter}
      onChange={setRegionFilter}
      options={[
        { value: "all", label: "All Regions" },
        ...regions.map((r) => ({ value: r.name, label: r.name })),
      ]}
      className="w-full sm:w-[145px]"
    />
  );

  const roleToolbar = (
    <FilterSelect
      label="Role"
      value={roleFilter}
      onChange={setRoleFilter}
      options={[
        { value: "all", label: "All Roles" },
        ...ROLES.map((r) => ({ value: r, label: r })),
      ]}
      className="w-full sm:w-[140px]"
    />
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm">
        <Link
          to="/reports"
          className="inline-flex items-center gap-1.5 font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          Reports
        </Link>
        <span className="text-muted-foreground" aria-hidden="true">
          /
        </span>
        <span className="font-semibold text-foreground">{report.title}</span>
      </div>

      <PageHeader title={report.title} description={report.description}>
        {report.slug === "redemption-status" ? (
          <Button asChild variant="outline" size="sm">
            <Link to="/redemptions">
              Manage redemptions
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        ) : null}
      </PageHeader>

      {report.slug === "targets-vs-achievement" ? (
        <>
          {(() => {
            const totalTarget = targetRows.reduce((s, r) => s + r.target, 0);
            const totalActual = targetRows.reduce((s, r) => s + r.actual, 0);
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <KpiCard
                  icon={Target}
                  tone="info"
                  label="Total Target"
                  value={formatNumber(totalTarget)}
                  hint={periodLabel}
                />
                <KpiCard
                  icon={Flag}
                  tone="success"
                  label="Total Placements"
                  value={formatNumber(totalActual)}
                  hint={`${formatNumber(targetRows.length)} employees`}
                />
                <KpiCard
                  icon={ArrowUpRight}
                  tone="danger"
                  label="Overall Achievement"
                  value={`${percent(totalActual, totalTarget)}%`}
                  hint={periodLabel}
                />
              </div>
            );
          })()}

          <SectionCard>
            <DataTable
              data={targetRows}
              columns={
                [
                  {
                    key: "employee",
                    header: "Employee",
                    sortValue: (r) => r.user.name,
                    cell: (r) => (
                      <div>
                        <p className="font-semibold">{r.user.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{r.user.empCode}</p>
                      </div>
                    ),
                  },
                  {
                    key: "role",
                    header: "Role",
                    sortValue: (r) => r.user.role,
                    cell: (r) => (
                      <StatusBadge tone="neutral" dot={false}>
                        {r.user.role}
                      </StatusBadge>
                    ),
                  },
                  {
                    key: "region",
                    header: "Region",
                    sortValue: (r) => r.user.region,
                    cell: (r) => r.user.region,
                  },
                  {
                    key: "target",
                    header: "Target",
                    align: "right",
                    sortValue: (r) => r.target,
                    cell: (r) => formatNumber(r.target),
                  },
                  {
                    key: "actual",
                    header: "Placements",
                    align: "right",
                    sortValue: (r) => r.actual,
                    cell: (r) => formatNumber(r.actual),
                  },
                  {
                    key: "achievement",
                    header: "Achievement %",
                    align: "right",
                    sortValue: (r) => r.achievement,
                    cell: (r) => (
                      <span
                        className={cn(
                          "font-bold tabular-nums",
                          toneTextClass(achievementTone(r.achievement)),
                        )}
                      >
                        {r.achievement}%
                      </span>
                    ),
                  },
                ] satisfies Column<TargetVsAchievementRow>[]
              }
              rowKey={(r) => r.user.id}
              searchText={(r) => `${r.user.name} ${r.user.empCode} ${r.user.region} ${r.user.role}`}
              searchPlaceholder="Search name or code"
              exportName={`targets-vs-achievement-${periodSlug}`}
              toolbar={
                <>
                  {periodToolbar}
                  {regionToolbar}
                  {roleToolbar}
                </>
              }
            />
          </SectionCard>
        </>
      ) : null}

      {report.slug === "scoops-earned" ? (
        <>
          {(() => {
            const totalPlacements = scoopsEarnedRows.reduce((s, r) => s + r.placementCredits, 0);
            const totalStones = scoopsEarnedRows.reduce((s, r) => s + r.stoneScoops, 0);
            const totalGames = scoopsEarnedRows.reduce((s, r) => s + r.gameScoops, 0);
            const totalEarned = totalPlacements + totalStones + totalGames;
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  icon={Coins}
                  tone="danger"
                  label="Total Scoops Earned"
                  value={formatCompact(totalEarned)}
                  hint={periodLabel}
                />
                <KpiCard
                  icon={Flag}
                  tone="info"
                  label="Placement Credits"
                  value={formatCompact(totalPlacements)}
                  hint={`${percent(totalPlacements, totalEarned)}% of earned`}
                />
                <KpiCard
                  icon={Target}
                  tone="success"
                  label="Scoop Stones"
                  value={formatCompact(totalStones)}
                  hint={`${percent(totalStones, totalEarned)}% of earned`}
                />
                <KpiCard
                  icon={Gamepad2}
                  tone="warning"
                  label="Engagement Games"
                  value={formatCompact(totalGames)}
                  hint={`${percent(totalGames, totalEarned)}% of earned`}
                />
              </div>
            );
          })()}

          <SectionCard>
            <DataTable
              data={scoopsEarnedRows}
              columns={
                [
                  {
                    key: "employee",
                    header: "Employee",
                    sortValue: (r) => r.user.name,
                    cell: (r) => (
                      <div>
                        <p className="font-semibold">{r.user.name}</p>
                        <p className="font-mono text-xs text-muted-foreground">{r.user.empCode}</p>
                      </div>
                    ),
                  },
                  {
                    key: "role",
                    header: "Role",
                    sortValue: (r) => r.user.role,
                    cell: (r) => (
                      <StatusBadge tone="neutral" dot={false}>
                        {r.user.role}
                      </StatusBadge>
                    ),
                  },
                  {
                    key: "region",
                    header: "Region",
                    sortValue: (r) => r.user.region,
                    cell: (r) => r.user.region,
                  },
                  {
                    key: "placements",
                    header: "Placement Credits",
                    align: "right",
                    sortValue: (r) => r.placementCredits,
                    cell: (r) => formatNumber(r.placementCredits),
                  },
                  {
                    key: "stones",
                    header: "Stone Scoops",
                    align: "right",
                    sortValue: (r) => r.stoneScoops,
                    cell: (r) => formatNumber(r.stoneScoops),
                  },
                  {
                    key: "games",
                    header: "Game Scoops",
                    align: "right",
                    sortValue: (r) => r.gameScoops,
                    cell: (r) => formatNumber(r.gameScoops),
                  },
                  {
                    key: "total",
                    header: "Total Earned",
                    align: "right",
                    sortValue: (r) => r.totalEarned,
                    cell: (r) => (
                      <span className="font-bold tabular-nums">{formatNumber(r.totalEarned)}</span>
                    ),
                  },
                ] satisfies Column<ScoopsEarnedRow>[]
              }
              rowKey={(r) => r.user.id}
              searchText={(r) => `${r.user.name} ${r.user.empCode} ${r.user.region}`}
              searchPlaceholder="Search name or code"
              initialSort={{ key: "total", dir: "desc" }}
              exportName={`scoops-earned-${periodSlug}`}
              toolbar={
                <>
                  {periodToolbar}
                  {regionToolbar}
                  {roleToolbar}
                </>
              }
            />
          </SectionCard>
        </>
      ) : null}

      {report.slug === "scoop-ledger" ? (
        <>
          {(() => {
            const credits = ledgerRows
              .filter((tx) => tx.scoops >= 0)
              .reduce((s, tx) => s + tx.scoops, 0);
            const debits = ledgerRows
              .filter((tx) => tx.scoops < 0)
              .reduce((s, tx) => s + Math.abs(tx.scoops), 0);
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <KpiCard
                  icon={Coins}
                  tone="success"
                  label="Total Credits"
                  value={formatCompact(credits)}
                  hint={`${formatNumber(ledgerRows.filter((tx) => tx.scoops >= 0).length)} credit entries`}
                />
                <KpiCard
                  icon={ArrowUpRight}
                  tone="danger"
                  label="Total Debits"
                  value={formatCompact(debits)}
                  hint={`${formatNumber(ledgerRows.filter((tx) => tx.scoops < 0).length)} debit entries`}
                />
                <KpiCard
                  icon={Scale}
                  tone="info"
                  label="Net Scoops"
                  value={formatCompact(credits - debits)}
                  hint={periodLabel}
                />
              </div>
            );
          })()}

          <SectionCard>
            <DataTable
              data={ledgerRows}
              columns={
                [
                  {
                    key: "id",
                    header: "Transaction ID",
                    sortValue: (tx) => tx.id,
                    className: "font-mono text-xs font-semibold",
                    cell: (tx) => tx.id,
                  },
                  {
                    key: "user",
                    header: "Employee",
                    sortValue: (tx) => tx.user,
                    cell: (tx) => (
                      <div>
                        <p className="font-semibold">{tx.user}</p>
                        <p className="font-mono text-xs text-muted-foreground">{tx.empCode}</p>
                      </div>
                    ),
                  },
                  {
                    key: "role",
                    header: "Role",
                    sortValue: (tx) => tx.role,
                    cell: (tx) => (
                      <StatusBadge tone="neutral" dot={false}>
                        {tx.role}
                      </StatusBadge>
                    ),
                  },
                  {
                    key: "region",
                    header: "Region",
                    sortValue: (tx) => tx.region,
                    cell: (tx) => tx.region,
                  },
                  {
                    key: "type",
                    header: "Type",
                    sortValue: (tx) => tx.type,
                    cell: (tx) => (
                      <StatusBadge tone={ledgerTypeTone[tx.type]}>{tx.type}</StatusBadge>
                    ),
                  },
                  {
                    key: "scoops",
                    header: "Scoops",
                    align: "right",
                    sortValue: (tx) => tx.scoops,
                    cell: (tx) => (
                      <span
                        className={cn(
                          "font-semibold tabular-nums",
                          tx.scoops >= 0 ? "text-success" : "text-primary",
                        )}
                      >
                        {tx.scoops >= 0 ? `+${formatNumber(tx.scoops)}` : formatNumber(tx.scoops)}
                      </span>
                    ),
                  },
                  {
                    key: "reference",
                    header: "Reference",
                    sortValue: (tx) => tx.reference,
                    className: "font-mono text-xs text-muted-foreground",
                    cell: (tx) => tx.reference,
                  },
                  {
                    key: "date",
                    header: "Date",
                    sortValue: (tx) => tx.date,
                    className: "whitespace-nowrap text-muted-foreground",
                    cell: (tx) => formatDisplayDate(tx.date),
                  },
                ] satisfies Column<LedgerEntry>[]
              }
              rowKey={(tx) => tx.id}
              searchText={(tx) => `${tx.empCode} ${tx.user} ${tx.id} ${tx.reference}`}
              searchPlaceholder="Search employee code or name"
              initialSort={{ key: "date", dir: "desc" }}
              exportName={`scoop-ledger-${periodSlug}`}
              toolbar={
                <>
                  {periodToolbar}
                  {regionToolbar}
                  {roleToolbar}
                  <FilterSelect
                    label="Type"
                    value={txTypeFilter}
                    onChange={setTxTypeFilter}
                    options={[
                      { value: "all", label: "All types" },
                      ...LEDGER_TYPES.map((t) => ({ value: t, label: t })),
                    ]}
                    className="w-full sm:w-[165px]"
                  />
                </>
              }
            />
          </SectionCard>
        </>
      ) : null}

      {report.slug === "redeemed-and-unredeemed" ? (
        <>
          {(() => {
            const totalEarned = redeemedUnredeemedRows.reduce((s, r) => s + r.earned, 0);
            const totalRedeemed = redeemedUnredeemedRows.reduce((s, r) => s + r.redeemed, 0);
            const totalOutstanding = redeemedUnredeemedRows.reduce((s, r) => s + r.outstanding, 0);
            const totalValue = scoopsToRupees(totalOutstanding, settings.scoopsPerRupee);
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  icon={Coins}
                  tone="info"
                  label="Scoops Earned"
                  value={formatCompact(totalEarned)}
                  hint={periodLabel}
                />
                <KpiCard
                  icon={ArrowUpRight}
                  tone="success"
                  label="Scoops Redeemed"
                  value={formatCompact(totalRedeemed)}
                  hint={`${percent(totalRedeemed, totalEarned)}% of earned`}
                />
                <KpiCard
                  icon={Scale}
                  tone="warning"
                  label="Unredeemed Scoops"
                  value={formatCompact(totalOutstanding)}
                  hint="Outstanding balance"
                />
                <KpiCard
                  icon={Banknote}
                  tone="danger"
                  label="Outstanding Value (₹)"
                  value={formatINR(totalValue)}
                  hint={formatScoopRate(settings.scoopsPerRupee)}
                />
              </div>
            );
          })()}

          <SectionCard>
            <DataTable
              data={redeemedUnredeemedRows}
              columns={
                [
                  {
                    key: "region",
                    header: "Region",
                    sortValue: (r) => r.region,
                    className: "font-semibold",
                    cell: (r) => r.region,
                  },
                  {
                    key: "role",
                    header: "Role",
                    sortValue: (r) => r.role,
                    cell: (r) => (
                      <StatusBadge tone="neutral" dot={false}>
                        {r.role}
                      </StatusBadge>
                    ),
                  },
                  {
                    key: "earned",
                    header: "Earned",
                    align: "right",
                    sortValue: (r) => r.earned,
                    cell: (r) => formatNumber(r.earned),
                  },
                  {
                    key: "redeemed",
                    header: "Redeemed",
                    align: "right",
                    sortValue: (r) => r.redeemed,
                    cell: (r) => formatNumber(r.redeemed),
                  },
                  {
                    key: "outstanding",
                    header: "Unredeemed",
                    align: "right",
                    sortValue: (r) => r.outstanding,
                    cell: (r) => (
                      <span className="font-semibold tabular-nums">
                        {formatNumber(r.outstanding)}
                      </span>
                    ),
                  },
                  {
                    key: "valueInr",
                    header: "Value (₹)",
                    align: "right",
                    sortValue: (r) => r.valueInr,
                    cell: (r) => (
                      <span className="font-semibold text-success tabular-nums">
                        ₹{formatNumber(r.valueInr)}
                      </span>
                    ),
                  },
                ] satisfies Column<RedeemedUnredeemedRow>[]
              }
              rowKey={(r) => r.id}
              searchText={(r) => `${r.region} ${r.role}`}
              searchPlaceholder="Search region or role"
              exportName={`redeemed-and-unredeemed-${periodSlug}`}
              toolbar={
                <>
                  {periodToolbar}
                  {regionToolbar}
                  {roleToolbar}
                </>
              }
            />
          </SectionCard>
        </>
      ) : null}

      {report.slug === "redemption-status" ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={PackageCheck}
              tone="info"
              label="Total Redemptions"
              value={formatNumber(redemptionSummary.totalRedemptions)}
              hint={periodLabel}
            />
            <KpiCard
              icon={Coins}
              tone="success"
              label="Vouchers Issued"
              value={formatNumber(redemptionSummary.vouchersIssued)}
            />
            <KpiCard
              icon={Target}
              tone="warning"
              label="Physical Gifts"
              value={formatNumber(redemptionSummary.totalGifts)}
              hint={`${redemptionSummary.requested} requested · ${redemptionSummary.dispatched} dispatched · ${redemptionSummary.delivered} delivered`}
            />
            <KpiCard
              icon={Scale}
              tone="danger"
              label="Scoops Redeemed (incl. TDS)"
              value={formatCompact(redemptionSummary.totalInclTds)}
              hint={`Incl. ${formatCompact(redemptionSummary.totalTdsScoops)} TDS (${settings.tdsPercent}%)`}
            />
          </div>

          <SectionCard>
            <DataTable
              data={redemptionSummary.rows}
              columns={
                [
                  {
                    key: "region",
                    header: "Region",
                    sortValue: (r) => r.region,
                    className: "font-semibold",
                    cell: (r) => r.region,
                  },
                  {
                    key: "vouchers",
                    header: "Vouchers",
                    align: "right",
                    sortValue: (r) => r.vouchers,
                    cell: (r) => formatNumber(r.vouchers),
                  },
                  {
                    key: "requested",
                    header: "Requested",
                    align: "right",
                    sortValue: (r) => r.requested,
                    cell: (r) => formatNumber(r.requested),
                  },
                  {
                    key: "dispatched",
                    header: "Dispatched",
                    align: "right",
                    sortValue: (r) => r.dispatched,
                    cell: (r) => formatNumber(r.dispatched),
                  },
                  {
                    key: "delivered",
                    header: "Delivered",
                    align: "right",
                    sortValue: (r) => r.delivered,
                    cell: (r) => formatNumber(r.delivered),
                  },
                  {
                    key: "scoopsRedeemed",
                    header: "Scoops Redeemed",
                    align: "right",
                    sortValue: (r) => r.scoopsRedeemed,
                    cell: (r) => formatNumber(r.scoopsRedeemed),
                  },
                  {
                    key: "tdsScoops",
                    header: `TDS (${settings.tdsPercent}%)`,
                    align: "right",
                    sortValue: (r) => r.tdsScoops,
                    cell: (r) => formatNumber(r.tdsScoops),
                  },
                  {
                    key: "totalInclTds",
                    header: "Total (incl. TDS)",
                    align: "right",
                    sortValue: (r) => r.totalInclTds,
                    className: "font-bold",
                    cell: (r) => formatNumber(r.totalInclTds),
                  },
                ] satisfies Column<RedemptionSummaryRow>[]
              }
              rowKey={(r) => r.id}
              searchText={(r) => r.region}
              searchPlaceholder="Search region"
              exportName={`redemption-status-summary-${periodSlug}`}
              toolbar={
                <>
                  {periodToolbar}
                  {roleToolbar}
                </>
              }
            />
          </SectionCard>
        </>
      ) : null}

      {report.slug === "engagement-games" ? (
        <>
          {(() => {
            const totalPlays = scopedGames.reduce((s, g) => s + g.plays, 0);
            const totalScoops = scopedGames.reduce((s, g) => s + g.scoopsGiven, 0);
            return (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <KpiCard
                  icon={Gamepad2}
                  tone="info"
                  label="Game Days"
                  value={formatNumber(scopedGames.length)}
                  hint={periodLabel}
                />
                <KpiCard
                  icon={Users}
                  tone="success"
                  label="Total Plays"
                  value={formatNumber(totalPlays)}
                />
                <KpiCard
                  icon={Coins}
                  tone="danger"
                  label="Scoops Given"
                  value={formatCompact(totalScoops)}
                />
              </div>
            );
          })()}

          <SectionCard
            action={
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant={gameViewMode === "per-day" ? "default" : "outline"}
                  onClick={() => setGameViewMode("per-day")}
                >
                  Per Day
                </Button>
                <Button
                  size="sm"
                  variant={gameViewMode === "per-outcome" ? "default" : "outline"}
                  onClick={() => setGameViewMode("per-outcome")}
                >
                  Per Outcome
                </Button>
              </div>
            }
          >
            {gameViewMode === "per-day" ? (
              <DataTable
                data={scopedGames}
                columns={
                  [
                    {
                      key: "date",
                      header: "Date",
                      sortValue: (g) => g.date,
                      cell: (g) => formatDisplayDate(g.date),
                    },
                    {
                      key: "game",
                      header: "Game",
                      sortValue: (g) => g.gameType,
                      cell: (g) => g.gameType,
                    },
                    {
                      key: "outcomes",
                      header: "Outcomes",
                      sortValue: (g) => g.outcomes.length,
                      cell: (g) => `${g.outcomes.length} outcomes`,
                    },
                    {
                      key: "plays",
                      header: "Plays",
                      align: "right",
                      sortValue: (g) => g.plays,
                      cell: (g) => formatNumber(g.plays),
                    },
                    {
                      key: "scoops",
                      header: "Scoops Given",
                      align: "right",
                      sortValue: (g) => g.scoopsGiven,
                      cell: (g) => formatNumber(g.scoopsGiven),
                    },
                  ] satisfies Column<GameSchedule>[]
                }
                rowKey={(g) => g.id}
                searchText={(g) => `${g.gameType} ${g.date}`}
                searchPlaceholder="Search game or date"
                exportName={`engagement-games-per-day-${periodSlug}`}
                toolbar={
                  <>
                    {periodToolbar}
                    <FilterSelect
                      label="Game"
                      value={gameTypeFilter}
                      onChange={setGameTypeFilter}
                      options={[
                        { value: "all", label: "All games" },
                        ...GAME_TYPES.map((gt) => ({ value: gt, label: gt })),
                      ]}
                      className="w-full sm:w-[165px]"
                    />
                  </>
                }
              />
            ) : (
              <DataTable
                data={gameOutcomeRows}
                columns={
                  [
                    {
                      key: "date",
                      header: "Date",
                      sortValue: (r) => r.date,
                      cell: (r) => formatDisplayDate(r.date),
                    },
                    {
                      key: "game",
                      header: "Game",
                      sortValue: (r) => r.gameType,
                      cell: (r) => r.gameType,
                    },
                    {
                      key: "outcome",
                      header: "Outcome",
                      sortValue: (r) => r.outcomeLabel,
                      cell: (r) => r.outcomeLabel,
                    },
                    {
                      key: "ratio",
                      header: "Winning Ratio %",
                      align: "right",
                      sortValue: (r) => r.winningRatio,
                      cell: (r) => `${r.winningRatio}%`,
                    },
                    {
                      key: "prize",
                      header: "Prize Scoops",
                      align: "right",
                      sortValue: (r) => r.prizeScoops,
                      cell: (r) => formatNumber(r.prizeScoops),
                    },
                    {
                      key: "plays",
                      header: "Plays",
                      align: "right",
                      sortValue: (r) => r.estimatedPlays,
                      cell: (r) => formatNumber(r.estimatedPlays),
                    },
                    {
                      key: "scoopsGiven",
                      header: "Scoops Given",
                      align: "right",
                      sortValue: (r) => r.estimatedScoopsGiven,
                      cell: (r) => formatNumber(r.estimatedScoopsGiven),
                    },
                  ] satisfies Column<GameOutcomeRow>[]
                }
                rowKey={(r) => r.id}
                searchText={(r) => `${r.gameType} ${r.outcomeLabel} ${r.date}`}
                searchPlaceholder="Search game or outcome"
                exportName={`engagement-games-per-outcome-${periodSlug}`}
                toolbar={
                  <>
                    {periodToolbar}
                    <FilterSelect
                      label="Game"
                      value={gameTypeFilter}
                      onChange={setGameTypeFilter}
                      options={[
                        { value: "all", label: "All games" },
                        ...GAME_TYPES.map((gt) => ({ value: gt, label: gt })),
                      ]}
                      className="w-full sm:w-[165px]"
                    />
                  </>
                }
              />
            )}
          </SectionCard>
        </>
      ) : null}
    </div>
  );
}
