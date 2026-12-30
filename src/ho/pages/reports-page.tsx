import { ArrowUpRight, Banknote, Coins, Scale, ShieldCheck } from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { LeaderboardsView } from "@/shared/components/leaderboards-view";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatCompact,
  formatINR,
  formatNumber,
  formatScoopRate,
  percent,
  scoopsToRupees,
} from "@/lib/format";
import { getUserRollup, sumStats } from "@/lib/metrics";
import {
  calculateTdsScoops,
  GAME_TYPES,
  ROLES,
  type TeamUser,
  type TrackedMonthKey,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const title = "Reports";
const description =
  "Targets vs achievement, Scoops summary, redemption status, engagement games, and leaderboards.";

const MONTHS = [
  { value: "all", label: "All Months (Season)" },
  { value: "2026-12", label: "December 2026" },
  { value: "2026-11", label: "November 2026" },
  { value: "2026-10", label: "October 2026" },
  { value: "2026-09", label: "September 2026" },
] as const;

interface TargetVsAchievementRow {
  user: TeamUser;
  target: number;
  actual: number;
  achievement: number;
}

interface ScoopsSummaryRow {
  id: string;
  region: string;
  earned: number;
  redeemed: number;
  expired: number;
  unredeemed: number;
}

interface RedemptionStatusRow {
  id: string;
  employee: string;
  empCode: string;
  reward: string;
  type: "Voucher" | "Physical Gift";
  baseScoops: number;
  tdsScoops: number;
  totalDeducted: number;
  status: string;
  trackingNumber: string;
  date: string;
}

export function ReportsPage() {
  const { regions, users, ledger, voucherRedemptions, physicalGifts, games, settings } = useStore();

  const [monthFilter, setMonthFilter] = useState<string>("all");
  const [regionFilter, setRegionFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [gameReportMode, setGameReportMode] = useState<"per-day" | "per-game">("per-day");

  const periodKey = monthFilter === "2026-12" ? "december" : "season";
  const scopedRegions = useMemo(
    () => (regionFilter === "all" ? regions : regions.filter((r) => r.name === regionFilter)),
    [regions, regionFilter],
  );
  const scopedStats = useMemo(() => sumStats(scopedRegions, periodKey), [scopedRegions, periodKey]);

  const totalIssued = scopedStats.scoopsIssued;
  const totalRedeemed = scopedStats.scoopsRedeemed;
  const outstandingScoops = Math.max(0, totalIssued - totalRedeemed);
  const totalLiability = scoopsToRupees(outstandingScoops, settings.scoopsPerRupee);

  // A. Targets vs Achievement (per-month tracked fields + hierarchical roll-ups)
  const targetRows = useMemo<TargetVsAchievementRow[]>(() => {
    const mk = monthFilter === "all" ? undefined : (monthFilter as TrackedMonthKey);
    return users
      .filter(
        (u) =>
          (regionFilter === "all" || u.region === regionFilter) &&
          (roleFilter === "all" || u.role === roleFilter),
      )
      .map((user) => {
        const rollup = getUserRollup(user, users, mk);
        return {
          user,
          target: rollup.target,
          actual: rollup.placements,
          achievement: rollup.target > 0 ? percent(rollup.placements, rollup.target) : 0,
        };
      });
  }, [users, regionFilter, roleFilter, monthFilter]);

  // B. Scoops Summary (avoiding double-counting TDS deductions)
  const scoopsSummaryRows = useMemo<ScoopsSummaryRow[]>(() => {
    return scopedRegions.map((r) => {
      const stat = r[periodKey];
      // Exclude TDS ledger entries from redeemed count so TDS is never double-counted as reward redemption
      const regionTds = ledger
        .filter((tx) => tx.region === r.name && tx.type === "TDS" && tx.status !== "Reversed")
        .reduce((sum, tx) => sum + Math.abs(tx.scoops), 0);
      const earned = stat.scoopsIssued;
      const redeemed = Math.max(0, stat.scoopsRedeemed - regionTds);
      const expired = 0; // Expiry policy pending confirmation
      const unredeemed = Math.max(0, earned - redeemed - expired);
      return {
        id: r.id,
        region: r.name,
        earned,
        redeemed,
        expired,
        unredeemed,
      };
    });
  }, [scopedRegions, periodKey, ledger]);

  // C. Redemption Status (Vouchers + Physical Gifts)
  const redemptionRows = useMemo<RedemptionStatusRow[]>(() => {
    const vouchers: RedemptionStatusRow[] = voucherRedemptions.map((v) => {
      const tds = calculateTdsScoops(v.baseScoops, settings.tdsPercent);
      return {
        id: v.id,
        employee: v.userName,
        empCode: v.empCode,
        reward: v.voucherName,
        type: "Voucher",
        baseScoops: v.baseScoops,
        tdsScoops: tds,
        totalDeducted: v.baseScoops + tds,
        status: "Issued",
        trackingNumber: v.voucherCode,
        date: v.redemptionDate,
      };
    });
    const gifts: RedemptionStatusRow[] = physicalGifts.map((g) => {
      const tds = calculateTdsScoops(g.baseScoops, settings.tdsPercent);
      return {
        id: g.id,
        employee: g.userName,
        empCode: g.empCode,
        reward: g.giftName,
        type: "Physical Gift",
        baseScoops: g.baseScoops,
        tdsScoops: tds,
        totalDeducted: g.baseScoops + tds,
        status: g.status,
        trackingNumber: g.trackingNumber || "—",
        date: g.redemptionDate,
      };
    });
    return [...vouchers, ...gifts].sort((a, b) => b.date.localeCompare(a.date));
  }, [voucherRedemptions, physicalGifts, settings.tdsPercent]);

  // D. Engagement Games (Per-Day & Per-Game)
  const perGameRows = useMemo(() => {
    return GAME_TYPES.map((gt) => {
      const matching = games.filter((g) => g.gameType === gt);
      return {
        id: gt,
        game: gt,
        date: `${matching.length} scheduled day(s)`,
        plays: matching.reduce((s, g) => s + g.plays, 0),
        scoopsGiven: matching.reduce((s, g) => s + g.scoopsGiven, 0),
      };
    });
  }, [games]);

  const targetColumns: Column<TargetVsAchievementRow>[] = [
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
      header: "Actual Placements",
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
          className={cn("font-bold tabular-nums", toneTextClass(achievementTone(r.achievement)))}
        >
          {r.achievement}%
        </span>
      ),
    },
  ];

  const scoopsColumns: Column<ScoopsSummaryRow>[] = [
    {
      key: "region",
      header: "Region",
      sortValue: (r) => r.region,
      className: "font-semibold",
      cell: (r) => r.region,
    },
    {
      key: "earned",
      header: "Scoops Earned",
      align: "right",
      sortValue: (r) => r.earned,
      cell: (r) => formatCompact(r.earned),
    },
    {
      key: "redeemed",
      header: "Scoops Redeemed",
      align: "right",
      sortValue: (r) => r.redeemed,
      cell: (r) => formatCompact(r.redeemed),
    },
    {
      key: "expired",
      header: "Scoops Expired",
      align: "right",
      sortValue: (r) => r.expired,
      cell: (r) => formatNumber(r.expired),
    },
    {
      key: "unredeemed",
      header: "Unredeemed Scoops",
      align: "right",
      sortValue: (r) => r.unredeemed,
      className: "font-bold",
      cell: (r) => formatCompact(r.unredeemed),
    },
  ];

  const redemptionColumns: Column<RedemptionStatusRow>[] = [
    {
      key: "id",
      header: "Redemption ID",
      sortValue: (r) => r.id,
      className: "font-mono text-xs font-semibold",
      cell: (r) => r.id,
    },
    {
      key: "employee",
      header: "Employee",
      sortValue: (r) => r.employee,
      cell: (r) => `${r.employee} (${r.empCode})`,
    },
    { key: "reward", header: "Reward", sortValue: (r) => r.reward, cell: (r) => r.reward },
    {
      key: "type",
      header: "Type",
      sortValue: (r) => r.type,
      cell: (r) => (
        <StatusBadge tone="neutral" dot={false}>
          {r.type}
        </StatusBadge>
      ),
    },
    {
      key: "base",
      header: "Base Scoops",
      align: "right",
      sortValue: (r) => r.baseScoops,
      cell: (r) => formatNumber(r.baseScoops),
    },
    {
      key: "tds",
      header: `TDS (${settings.tdsPercent}%)`,
      align: "right",
      sortValue: (r) => r.tdsScoops,
      cell: (r) => formatNumber(r.tdsScoops),
    },
    {
      key: "total",
      header: "Total Deducted",
      align: "right",
      sortValue: (r) => r.totalDeducted,
      className: "font-bold",
      cell: (r) => formatNumber(r.totalDeducted),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      cell: (r) => <StatusBadge tone="info">{r.status}</StatusBadge>,
    },
    {
      key: "tracking",
      header: "Tracking / Code",
      sortValue: (r) => r.trackingNumber,
      className: "font-mono text-xs",
      cell: (r) => r.trackingNumber,
    },
    {
      key: "date",
      header: "Date",
      sortValue: (r) => r.date,
      className: "whitespace-nowrap",
      cell: (r) => r.date,
    },
  ];

  return (
    <>
      <PageHeader title={title} description={description} />

      <div className="mb-4 flex items-start gap-2.5 rounded-xl border bg-card px-4 py-2.5 text-xs text-muted-foreground shadow-card">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <span className="font-semibold text-foreground">Programme reporting (Demo data):</span>{" "}
          Calculations use conversion rate{" "}
          <span className="font-semibold text-foreground">
            {formatScoopRate(settings.scoopsPerRupee)}
          </span>{" "}
          and TDS rate <span className="font-semibold text-foreground">{settings.tdsPercent}%</span>
          .
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Coins}
          tone="danger"
          label="Total Scoops Issued"
          value={formatCompact(totalIssued)}
          hint={`Worth ${formatINR(scoopsToRupees(totalIssued, settings.scoopsPerRupee))}`}
        />
        <KpiCard
          icon={ArrowUpRight}
          tone="success"
          label="Total Scoops Redeemed"
          value={formatCompact(totalRedeemed)}
          hint={`${percent(totalRedeemed, totalIssued)}% of issued`}
        />
        <KpiCard
          icon={Scale}
          tone="info"
          label="Outstanding Scoops"
          value={formatCompact(outstandingScoops)}
          hint="Unredeemed balance"
        />
        <KpiCard
          icon={Banknote}
          tone="warning"
          label="Total Liability (₹)"
          value={formatINR(totalLiability)}
          hint={formatScoopRate(settings.scoopsPerRupee)}
        />
      </div>

      <Tabs defaultValue="reports" className="mt-4">
        <TabsList>
          <TabsTrigger value="reports">Reports</TabsTrigger>
          <TabsTrigger value="leaderboards">Leaderboards</TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="mt-3 space-y-4">
          {/* A. Targets vs Achievement */}
          <SectionCard
            title="A. Targets vs Achievement"
            description="Employee placement performance calculated from shared records."
          >
            <DataTable
              data={targetRows}
              columns={targetColumns}
              rowKey={(r) => r.user.id}
              searchText={(r) => `${r.user.name} ${r.user.empCode} ${r.user.region} ${r.user.role}`}
              searchPlaceholder="Search employee"
              exportName={`targets-vs-achievement-${monthFilter}`}
              toolbar={
                <>
                  <FilterSelect
                    label="Month"
                    value={monthFilter}
                    onChange={setMonthFilter}
                    options={MONTHS.map((m) => ({ value: m.value, label: m.label }))}
                    className="w-full sm:w-[175px]"
                  />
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
                  <FilterSelect
                    label="Role"
                    value={roleFilter}
                    onChange={setRoleFilter}
                    options={[
                      { value: "all", label: "All Roles" },
                      ...ROLES.map((r) => ({ value: r, label: r })),
                    ]}
                    className="w-full sm:w-[130px]"
                  />
                </>
              }
            />
          </SectionCard>

          {/* B. Scoops Summary */}
          <SectionCard
            title="B. Scoops Summary"
            description="Scoops earned, redeemed, expired, and unredeemed (excluding TDS double-counting)."
          >
            <DataTable
              data={scoopsSummaryRows}
              columns={scoopsColumns}
              rowKey={(r) => r.id}
              exportName={`scoops-summary-${periodKey}`}
            />
          </SectionCard>

          {/* C. Redemption Status */}
          <SectionCard
            title="C. Redemption Status"
            description="Combined voucher and physical gift redemption status with TDS breakdown."
          >
            <DataTable
              data={redemptionRows}
              columns={redemptionColumns}
              rowKey={(r) => r.id}
              searchText={(r) => `${r.id} ${r.employee} ${r.reward} ${r.trackingNumber}`}
              searchPlaceholder="Search ID, employee, reward or tracking"
              exportName="redemption-status-report"
            />
          </SectionCard>

          {/* D. Engagement Games */}
          <SectionCard
            title="D. Engagement Games"
            description="Per-day and per-game plays and Scoops distributed."
            action={
              <div className="flex gap-1.5">
                <Button
                  size="sm"
                  variant={gameReportMode === "per-day" ? "default" : "outline"}
                  onClick={() => setGameReportMode("per-day")}
                >
                  Per Day
                </Button>
                <Button
                  size="sm"
                  variant={gameReportMode === "per-game" ? "default" : "outline"}
                  onClick={() => setGameReportMode("per-game")}
                >
                  Per Game
                </Button>
              </div>
            }
          >
            {gameReportMode === "per-day" ? (
              <DataTable
                data={games}
                columns={[
                  {
                    key: "game",
                    header: "Game",
                    sortValue: (g) => g.gameType,
                    cell: (g) => g.gameType,
                  },
                  { key: "date", header: "Date", sortValue: (g) => g.date, cell: (g) => g.date },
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
                ]}
                rowKey={(g) => g.id}
                exportName="engagement-games-per-day"
              />
            ) : (
              <DataTable
                data={perGameRows}
                columns={[
                  { key: "game", header: "Game", sortValue: (r) => r.game, cell: (r) => r.game },
                  {
                    key: "date",
                    header: "Schedule",
                    sortValue: (r) => r.date,
                    cell: (r) => r.date,
                  },
                  {
                    key: "plays",
                    header: "Plays",
                    align: "right",
                    sortValue: (r) => r.plays,
                    cell: (r) => formatNumber(r.plays),
                  },
                  {
                    key: "scoops",
                    header: "Scoops Given",
                    align: "right",
                    sortValue: (r) => r.scoopsGiven,
                    cell: (r) => formatNumber(r.scoopsGiven),
                  },
                ]}
                rowKey={(r) => r.id}
                exportName="engagement-games-per-game"
              />
            )}
          </SectionCard>
        </TabsContent>

        <TabsContent value="leaderboards" className="mt-3">
          <LeaderboardsView mode="ho" />
        </TabsContent>
      </Tabs>
    </>
  );
}
