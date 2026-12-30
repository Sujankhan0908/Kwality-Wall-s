import { Link } from "@tanstack/react-router";
import { Banknote, CheckCircle2, Coins, Download, Flag, Upload, Users } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { Segmented } from "@/shared/components/segmented";
import { achievementTone, toneTextClass } from "@/shared/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { downloadCsv } from "@/lib/export";
import { formatCompact, formatINR, formatNumber, percent, scoopsToRupees } from "@/lib/format";
import { computeMonthlyPlacements, computeWeeklyDecember, sumStats } from "@/lib/metrics";
import { type Period, type Region } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const placementConfig = {
  actual: { label: "Placements", color: "var(--chart-1)" },
  plan: { label: "Plan", color: "var(--chart-3)" },
} satisfies ChartConfig;

const achievementConfig = {
  achievement: { label: "% of target", color: "var(--chart-1)" },
} satisfies ChartConfig;

const categoryColors = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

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
  const { regions, users, uploads, settings, redemptionCategories } = useStore();

  const period: Period = search.period === "december" ? "december" : "season";
  const selected = regions.find((region) => region.id === search.region);
  const scope = selected ? [selected] : regions;
  const scopedUsers = selected ? users.filter((u) => u.region === selected.name) : users;

  const stat = sumStats(scope, period);
  const season = sumStats(scope, "season");
  const liability = scoopsToRupees(
    season.scoopsIssued - season.scoopsRedeemed,
    settings.scoopsPerRupee,
  );
  const periodLabel = period === "season" ? "Season to date" : "December 2026";

  const categoryConfig = Object.fromEntries(
    redemptionCategories.map((item, index) => [
      item.category,
      { label: item.category, color: categoryColors[index] ?? "var(--chart-5)" },
    ]),
  ) satisfies ChartConfig;

  const trend =
    period === "season"
      ? computeMonthlyPlacements(scopedUsers).map((point) => ({
          month: point.month,
          plan: point.target,
          actual: point.placements,
        }))
      : computeWeeklyDecember(scopedUsers).map((point) => ({
          month: point.week,
          plan: Math.round(stat.target / 4),
          actual: point.placements,
        }));

  const achievement = regions
    .map((region) => ({
      name: region.name,
      id: region.id,
      achievement: percent(region[period].placements, region[period].target),
    }))
    .sort((a, b) => b.achievement - a.achievement);

  const lastUpload = uploads.find((upload) => upload.status !== "Failed");

  const columns: Column<Region>[] = [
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
      sortValue: (r) => r[period].placements,
      cell: (r) => formatNumber(r[period].placements),
    },
    {
      key: "achievement",
      header: "Target achievement",
      align: "right",
      sortValue: (r) => percent(r[period].placements, r[period].target),
      cell: (r) => {
        const value = percent(r[period].placements, r[period].target);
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
      sortValue: (r) => r[period].scoopsIssued,
      cell: (r) => formatCompact(r[period].scoopsIssued),
    },
    {
      key: "redeemed",
      header: "Redeemed",
      align: "right",
      sortValue: (r) => percent(r[period].scoopsRedeemed, r[period].scoopsIssued),
      cell: (r) => `${percent(r[period].scoopsRedeemed, r[period].scoopsIssued)}%`,
    },
  ];

  const downloadReport = () => {
    downloadCsv(
      `scoop-club-overview-${period}`,
      ["Region", "Target", "Placements", "Target achievement %", "Scoops issued", "Redeemed %"],
      scope.map((r) => {
        const s = r[period];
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

  return (
    <>
      <PageHeader
        title="National overview"
        description={`${periodLabel} · ${settings.seasonName}${selected ? ` · ${selected.name} region` : ""}`}
      >
        <Segmented
          label="Period"
          value={period}
          onChange={(value) => onSearchChange((prev) => ({ ...prev, period: value }))}
          options={[
            { value: "season", label: "Season" },
            { value: "december", label: "December" },
          ]}
        />
        <FilterSelect
          label="Region"
          value={selected?.id ?? "all"}
          onChange={(value) => onSearchChange((prev) => ({ ...prev, region: value }))}
          options={[
            { value: "all", label: "All regions" },
            ...regions.map((r) => ({ value: r.id, label: r.name })),
          ]}
        />
        <Button onClick={downloadReport}>
          <Download aria-hidden="true" />
          Download report
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        <KpiCard
          icon={Flag}
          tone="danger"
          label="Placements vs plan"
          value={formatNumber(stat.placements)}
          progress={percent(stat.placements, stat.target)}
          hint={`${percent(stat.placements, stat.target)}% of ${formatNumber(stat.target)} plan`}
        />
        <KpiCard
          icon={Coins}
          tone="neutral"
          label="Scoops issued"
          value={formatCompact(stat.scoopsIssued)}
          hint={`Worth ${formatINR(scoopsToRupees(stat.scoopsIssued, settings.scoopsPerRupee))} · ${formatCompact(stat.scoopsRedeemed)} redeemed`}
        />
        <KpiCard
          icon={Banknote}
          tone="danger"
          label="Outstanding liability"
          value={formatINR(liability)}
          hint={`${formatCompact(season.scoopsIssued - season.scoopsRedeemed)} Scoops unredeemed, season`}
        />
      </div>

      <div className="mt-3.5 grid gap-3.5 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Placement performance"
          description={
            period === "season"
              ? "Monthly placements against plan. December is month to date."
              : "Weekly placements against plan."
          }
        >
          <ChartContainer config={placementConfig} className="aspect-auto h-[260px] w-full">
            <ComposedChart data={trend} margin={{ left: 12, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={64}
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

        <SectionCard
          title="Data upload summary"
          description="Field data is refreshed from the HO data dump."
        >
          <div className="flex items-start gap-3 rounded-lg bg-success-soft p-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wide text-success">
                Last successful upload
              </p>
              <p className="mt-0.5 text-sm font-semibold">{lastUpload?.date ?? "No uploads yet"}</p>
              <p className="truncate text-xs text-muted-foreground">{lastUpload?.file}</p>
            </div>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            {[
              { label: "Users refreshed", value: formatNumber(lastUpload?.users ?? 0) },
              { label: "Records processed", value: formatNumber(lastUpload?.records ?? 0) },
              { label: "Errors", value: formatNumber(lastUpload?.errors ?? 0) },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border p-2.5">
                <dd className="text-base font-bold tabular-nums">{item.value}</dd>
                <dt className="mt-0.5 text-[11px] text-muted-foreground">{item.label}</dt>
              </div>
            ))}
          </dl>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button asChild>
              <Link to="/uploads">
                <Upload aria-hidden="true" />
                Upload Data Dump
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/team">
                <Users aria-hidden="true" />
                Manage Users
              </Link>
            </Button>
          </div>
        </SectionCard>
      </div>

      <div className="mt-3.5 grid gap-3.5 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Regional performance"
          description={`${periodLabel}. Click a column to sort.`}
        >
          <DataTable
            data={scope}
            columns={columns}
            rowKey={(r) => r.id}
            initialSort={{ key: "achievement", dir: "desc" }}
            exportName={`regional-performance-${period}`}
          />
        </SectionCard>

        <SectionCard
          title="Regional target achievement"
          description={`Placements as a share of target, ${periodLabel.toLowerCase()}.`}
        >
          <ChartContainer config={achievementConfig} className="aspect-auto h-[270px] w-full">
            <BarChart data={achievement} layout="vertical" margin={{ left: 0, right: 36 }}>
              <CartesianGrid horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 100]}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: number) => `${value}%`}
              />
              <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={82} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="achievement" radius={4} maxBarSize={18}>
                {achievement.map((item) => (
                  <Cell
                    key={item.id}
                    fill="var(--color-achievement)"
                    fillOpacity={selected && selected.id !== item.id ? 0.3 : 1}
                  />
                ))}
                <LabelList
                  dataKey="achievement"
                  position="right"
                  formatter={(value: number) => `${value}%`}
                  className="fill-foreground text-xs font-semibold"
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        </SectionCard>
      </div>

      <div className="mt-3.5">
        <SectionCard
          title="Reward redemption categories"
          description="Share of Scoops redeemed by category, national."
        >
          <div className="grid items-center gap-4 sm:grid-cols-[200px_minmax(0,1fr)]">
            <ChartContainer config={categoryConfig} className="mx-auto aspect-square h-[200px]">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent hideLabel />} />
                <Pie
                  data={redemptionCategories}
                  dataKey="share"
                  nameKey="category"
                  innerRadius={58}
                  outerRadius={88}
                  strokeWidth={2}
                  paddingAngle={2}
                >
                  {redemptionCategories.map((item, index) => (
                    <Cell key={item.category} fill={categoryColors[index] ?? "var(--chart-5)"} />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
            <ul className="space-y-3">
              {redemptionCategories.map((item, index) => (
                <li key={item.category}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="flex min-w-0 items-center gap-2">
                      <span
                        className="size-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: categoryColors[index] ?? "var(--chart-5)" }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-medium">{item.category}</span>
                    </span>
                    <span className="font-semibold tabular-nums">{item.share}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${item.share}%`,
                        backgroundColor: categoryColors[index] ?? "var(--chart-5)",
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </SectionCard>
      </div>
    </>
  );
}
