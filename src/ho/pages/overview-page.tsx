import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Banknote,
  Coins,
  Download,
  Flag,
  Gamepad2,
  Gift,
  Upload,
  Users,
} from "lucide-react";
import { useState } from "react";
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { downloadCsv } from "@/lib/export";
import {
  formatCompact,
  formatDisplayDate,
  formatINR,
  formatNumber,
  percent,
  scoopsToRupees,
} from "@/lib/format";
import { computePeriodOverview, getUserRollup, type RegionalPeriodRow } from "@/lib/metrics";
import { type TrackedMonthKey } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";

const placementConfig = {
  actual: { label: "Placements", color: "var(--chart-1)" },
  plan: { label: "Target", color: "var(--chart-3)" },
} satisfies ChartConfig;

const SHORT_MONTHS = [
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

function formatUploadDateShort(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return formatDisplayDate(trimmed);
  }
  const match =
    /(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?:\s+(\d{4}))?/i.exec(trimmed);
  if (match) {
    const day = Number(match[1]);
    const month = match[2]!.charAt(0).toUpperCase() + match[2]!.slice(1, 3).toLowerCase();
    const year = match[3] ?? String(new Date().getFullYear());
    return `${day} ${month} ${year}`;
  }
  return trimmed;
}

function getOpenUploadMonthsLabel(now: Date = new Date()): string {
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const prevYear = curMonth === 0 ? curYear - 1 : curYear;
  const prevMonth = curMonth === 0 ? 11 : curMonth - 1;
  return `${SHORT_MONTHS[prevMonth]} ${prevYear}, ${SHORT_MONTHS[curMonth]} ${curYear}`;
}

export interface OverviewSearch {
  period?: string | undefined;
  region?: string | undefined;
}

export function OverviewPage({
  search,
  onSearchChange,
}: {
  search: OverviewSearch;
  onSearchChange: (updater: (prev: OverviewSearch) => OverviewSearch) => void;
}) {
  const {
    regions,
    users,
    ledger,
    seasons,
    voucherRedemptions,
    physicalGifts,
    games,
    uploads,
    settings,
  } = useStore();

  const [detailRegionId, setDetailRegionId] = useState<string | null>(null);
  const selected = regions.find((region) => region.id === search.region);

  const {
    periodOptions,
    selectedOption,
    activeSeason,
    scopedRows,
    scopedUsers,
    stat,
    placementTrend,
  } = computePeriodOverview({
    regions,
    users,
    ledger,
    seasons,
    periodValue: search.period,
    selectedRegionId: selected?.id,
  });

  const periodFilter = selectedOption?.value ?? "";
  const periodLabel = selectedOption?.label ?? activeSeason?.name ?? "Season";
  const activeUsersCount = scopedUsers.filter((u) => u.status === "Active").length;

  const monthsSet = new Set(selectedOption?.months ?? []);

  let placementScoops = 0;
  let stoneScoops = 0;
  let gameScoops = 0;
  for (const entry of ledger) {
    if (entry.status !== "Completed" || entry.scoops <= 0) continue;
    if (selected && entry.region !== selected.name) continue;
    if (monthsSet.size > 0 && !monthsSet.has(entry.date.slice(0, 7))) continue;
    if (entry.type === "Placement credit") placementScoops += entry.scoops;
    else if (entry.type === "Scoop Stone") stoneScoops += entry.scoops;
    else if (entry.type === "Game") gameScoops += entry.scoops;
  }

  const liability = scoopsToRupees(
    Math.max(0, stat.scoopsIssued - stat.scoopsRedeemed),
    settings.scoopsPerRupee,
  );

  // Rewards summary (matches Redemptions page totals)
  const vouchersIssuedCount = voucherRedemptions.length;
  const giftCounts = {
    Placed: physicalGifts.filter((g) => g.status === "Placed").length,
    Packed: physicalGifts.filter((g) => g.status === "Packed").length,
    Shipped: physicalGifts.filter((g) => g.status === "Shipped").length,
    Delivered: physicalGifts.filter((g) => g.status === "Delivered").length,
  };
  const giftsWaitingToShip = giftCounts.Placed + giftCounts.Packed;

  // Engagement games summary (matches Engagement Games page)
  const nextScheduledGame = [...games]
    .filter((g) => g.status === "Scheduled")
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const lastCompletedGame = [...games]
    .filter((g) => g.status === "Completed")
    .sort((a, b) => b.date.localeCompare(a.date))[0];

  // Data uploads summary (matches Data Uploads page)
  const latestUpload = uploads.find((u) => u.status !== "Failed") ?? uploads[0];
  const openUploadMonths = getOpenUploadMonthsLabel();

  const columns: Column<RegionalPeriodRow>[] = [
    {
      key: "region",
      header: "Region",
      sortValue: (r) => r.name,
      cell: (r) => <span className="font-semibold">{r.name}</span>,
    },
    {
      key: "placements",
      header: "Placements",
      align: "right",
      sortValue: (r) => r.stat.placements,
      cell: (r) => formatNumber(r.stat.placements),
    },
    {
      key: "target",
      header: "Target",
      align: "right",
      sortValue: (r) => r.stat.target,
      cell: (r) => formatNumber(r.stat.target),
    },
    {
      key: "achievement",
      header: "Target achievement",
      align: "right",
      sortValue: (r) => percent(r.stat.placements, r.stat.target),
      cell: (r) => {
        const value = percent(r.stat.placements, r.stat.target);
        return (
          <span className={cn("font-semibold", toneTextClass(achievementTone(value)))}>
            {value}%
          </span>
        );
      },
    },
    {
      key: "scoops",
      header: "Scoops issued",
      align: "right",
      sortValue: (r) => r.stat.scoopsIssued,
      cell: (r) => formatCompact(r.stat.scoopsIssued),
    },
    {
      key: "redeemed",
      header: "Redeemed",
      align: "right",
      sortValue: (r) => percent(r.stat.scoopsRedeemed, r.stat.scoopsIssued),
      cell: (r) => `${percent(r.stat.scoopsRedeemed, r.stat.scoopsIssued)}%`,
    },
  ];

  const downloadReport = () => {
    const slug = periodFilter.replace(/[:\s]+/g, "-").toLowerCase();
    downloadCsv(
      `scoop-club-overview-${slug}`,
      ["Region", "Target", "Placements", "Target achievement %", "Scoops issued", "Redeemed %"],
      scopedRows.map((r) => {
        const s = r.stat;
        return [
          r.name,
          s.target,
          s.placements,
          percent(s.placements, s.target),
          s.scoopsIssued,
          percent(s.scoopsRedeemed, s.scoopsIssued),
        ];
      }),
    );
    toast.success("Overview report downloaded");
  };

  const detailRegion = regions.find((r) => r.id === detailRegionId);
  const detailRow = scopedRows.find((r) => r.id === detailRegionId);
  const detailActiveUsers = detailRegion
    ? users.filter((u) => u.region === detailRegion.name && u.status === "Active").length
    : 0;
  const detailAsms = detailRegion
    ? users.filter((u) => u.region === detailRegion.name && u.role === "ASM")
    : [];
  const detailMemberStats = detailRegion
    ? users
        .filter(
          (u) =>
            u.region === detailRegion.name &&
            u.status === "Active" &&
            (u.role === "RSSM" || u.role === "BDA" || u.role === "CSO / SE / CSE"),
        )
        .map((u) => {
          let placed = 0;
          let target = 0;
          for (const mk of selectedOption?.months ?? []) {
            const rollup = getUserRollup(u, users, mk as TrackedMonthKey);
            placed += rollup.placements;
            target += rollup.target;
          }
          return {
            user: u,
            placed,
            target,
            achievement: percent(placed, target),
          };
        })
        .sort((a, b) => b.achievement - a.achievement || b.placed - a.placed)
    : [];
  const detailTopMembers = detailMemberStats.slice(0, 3);
  const detailBottomMembers =
    detailMemberStats.length > 3 ? [...detailMemberStats].reverse().slice(0, 3) : [];

  const kpiCards = [
    {
      label: "Active Participants",
      value: formatNumber(activeUsersCount),
      hint: `${formatNumber(scopedUsers.length)} total users`,
      icon: Users,
      iconBoxClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Total Placements",
      value: formatNumber(stat.placements),
      hint: `${percent(stat.placements, stat.target)}% of ${formatNumber(stat.target)} target`,
      icon: Flag,
      iconBoxClass: "bg-sky-50 text-sky-600",
    },
    {
      label: "Scoops Issued",
      value: formatCompact(stat.scoopsIssued),
      hint: `Worth ${formatINR(scoopsToRupees(stat.scoopsIssued, settings.scoopsPerRupee))} · ${formatCompact(stat.scoopsRedeemed)} redeemed`,
      subHint: `Placements ${formatCompact(placementScoops)} · Stones ${formatCompact(stoneScoops)} · Games ${formatCompact(gameScoops)}`,
      icon: Coins,
      iconBoxClass: "bg-violet-50 text-violet-600",
    },
    {
      label: "Outstanding Liability",
      value: formatINR(liability),
      hint: `${formatCompact(Math.max(0, stat.scoopsIssued - stat.scoopsRedeemed))} Scoops unredeemed`,
      icon: Banknote,
      iconBoxClass: "bg-rose-50 text-primary",
    },
  ];

  return (
    <div className="space-y-4">
      {/* 1. Header + Compact Filter Controls */}
      <PageHeader
        title="Scoop Club Overview"
        description={selected ? `${selected.name} region` : undefined}
      >
        <Button variant="outline" size="sm" onClick={downloadReport}>
          <Download aria-hidden="true" />
          Download report
        </Button>
        <FilterSelect
          label="Region"
          value={selected?.id ?? "all"}
          onChange={(value) => onSearchChange((prev) => ({ ...prev, region: value }))}
          options={[
            { value: "all", label: "All regions" },
            ...regions.map((r) => ({ value: r.id, label: r.name })),
          ]}
        />
        <FilterSelect
          label="Period"
          value={periodFilter}
          onChange={(value) => onSearchChange((prev) => ({ ...prev, period: value }))}
          options={periodOptions.map((o) => ({ value: o.value, label: o.label }))}
          className="w-full sm:w-[215px]"
        />
      </PageHeader>

      {/* 2. Four Prominent KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {kpiCards.map((card) => (
          <div
            key={card.label}
            className="flex items-start justify-between gap-3 rounded-xl border bg-card p-4 shadow-card"
          >
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                {card.label}
              </p>
              <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-foreground tabular-nums sm:text-[26px]">
                {card.value}
              </p>
              <p className="mt-1 truncate text-xs text-muted-foreground">{card.hint}</p>
              {"subHint" in card && card.subHint ? (
                <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{card.subHint}</p>
              ) : null}
            </div>
            <span
              className={cn(
                "inline-flex size-9 shrink-0 items-center justify-center rounded-lg",
                card.iconBoxClass,
              )}
              aria-hidden="true"
            >
              <card.icon className="size-4" />
            </span>
          </div>
        ))}
      </div>

      {/* 3. Three Summary Cards: Rewards, Engagement Games, Data Uploads */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
        <div className="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-card">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Rewards
              </p>
              <Gift className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-2 text-lg font-bold tabular-nums text-foreground">
              {formatNumber(vouchersIssuedCount)} vouchers issued
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Gifts: {giftCounts.Placed} Placed · {giftCounts.Packed} Packed · {giftCounts.Shipped}{" "}
              Shipped · {giftCounts.Delivered} Delivered
            </p>
            <p className="mt-1 text-xs font-medium text-warning">
              Gifts waiting to ship: {formatNumber(giftsWaitingToShip)}
            </p>
          </div>
          <Link
            to="/redemptions"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Redemptions
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-card">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Engagement games
              </p>
              <Gamepad2 className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-2 text-sm font-bold text-foreground">
              {nextScheduledGame
                ? `Next: ${formatDisplayDate(nextScheduledGame.date)} · ${nextScheduledGame.gameType}`
                : "No upcoming game scheduled"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {lastCompletedGame
                ? `Last (${formatDisplayDate(lastCompletedGame.date)}): ${formatNumber(lastCompletedGame.plays)} plays · ${formatNumber(lastCompletedGame.scoopsGiven)} Scoops given`
                : "No completed game days yet"}
            </p>
          </div>
          <Link
            to="/games"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Engagement Games
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-card">
          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Data uploads
              </p>
              <Upload className="size-4 text-primary" aria-hidden="true" />
            </div>
            <p className="mt-2 text-sm font-bold text-foreground">
              {latestUpload
                ? `Last: ${formatUploadDateShort(latestUpload.date)} · ${latestUpload.type}`
                : "No uploads yet"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Open for upload: {openUploadMonths}
            </p>
          </div>
          <Link
            to="/uploads"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
          >
            Data Uploads
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* 4. Regional Performance Table + Placement Performance Trend Side by Side */}
      <div className="grid gap-4 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Regional performance"
          description={`${periodLabel}. Click a region for details.`}
        >
          <DataTable
            data={scopedRows}
            columns={columns}
            rowKey={(r) => r.id}
            onRowClick={(r) => setDetailRegionId(r.id)}
            initialSort={{ key: "achievement", dir: "desc" }}
            exportName={`regional-performance-${periodFilter.replace(/[:\s]+/g, "-").toLowerCase()}`}
          />
        </SectionCard>

        <SectionCard
          title="Placement performance trend"
          description={`Placements against target for ${periodLabel}.`}
        >
          <ChartContainer config={placementConfig} className="aspect-auto h-[270px] w-full">
            <ComposedChart data={placementTrend} margin={{ left: 12, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={56}
                tickFormatter={(value: number) => formatNumber(value)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="actual"
                fill="var(--color-actual)"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
              <Line
                dataKey="plan"
                type="monotone"
                stroke="var(--color-plan)"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={{ r: 3 }}
              />
            </ComposedChart>
          </ChartContainer>
        </SectionCard>
      </div>

      {/* Region Detail Dialog */}
      <Dialog
        open={Boolean(detailRegion && detailRow)}
        onOpenChange={(open) => (open ? undefined : setDetailRegionId(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {detailRegion && detailRow ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle>{detailRegion.name} region</DialogTitle>
                  <StatusBadge
                    tone={achievementTone(
                      percent(detailRow.stat.placements, detailRow.stat.target),
                    )}
                  >
                    {percent(detailRow.stat.placements, detailRow.stat.target)}% of target
                  </StatusBadge>
                </div>
                <DialogDescription>
                  {detailRegion.hub} hub · ASM{" "}
                  {detailAsms.length > 0
                    ? detailAsms.map((a) => a.name).join(", ")
                    : detailRegion.rsm}
                </DialogDescription>
              </DialogHeader>

              <dl className="mt-2 grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Placed / target</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">
                    {formatNumber(detailRow.stat.placements)}{" "}
                    <span className="text-sm font-medium text-muted-foreground">
                      / {formatNumber(detailRow.stat.target)}
                    </span>
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Active users</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">
                    {formatNumber(detailActiveUsers)}
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Scoops issued</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">
                    {formatCompact(detailRow.stat.scoopsIssued)}
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Scoops redeemed</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">
                    {formatCompact(detailRow.stat.scoopsRedeemed)}
                  </dd>
                </div>
              </dl>

              {detailTopMembers.length > 0 ? (
                <div className="mt-3 space-y-3">
                  <div>
                    <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Top members ({periodLabel})
                    </p>
                    <div className="divide-y rounded-lg border">
                      {detailTopMembers.map((m) => (
                        <div
                          key={m.user.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold">{m.user.name}</p>
                            <p className="text-muted-foreground">{m.user.role}</p>
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <p
                              className={cn(
                                "font-bold",
                                toneTextClass(achievementTone(m.achievement)),
                              )}
                            >
                              {m.achievement}%
                            </p>
                            <p className="text-muted-foreground">
                              {formatNumber(m.placed)} / {formatNumber(m.target)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {detailBottomMembers.length > 0 ? (
                    <div>
                      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Bottom members ({periodLabel})
                      </p>
                      <div className="divide-y rounded-lg border">
                        {detailBottomMembers.map((m) => (
                          <div
                            key={m.user.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold">{m.user.name}</p>
                              <p className="text-muted-foreground">{m.user.role}</p>
                            </div>
                            <div className="shrink-0 text-right tabular-nums">
                              <p
                                className={cn(
                                  "font-bold",
                                  toneTextClass(achievementTone(m.achievement)),
                                )}
                              >
                                {m.achievement}%
                              </p>
                              <p className="text-muted-foreground">
                                {formatNumber(m.placed)} / {formatNumber(m.target)}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
