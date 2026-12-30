import { MapPin } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { DataTable, type Column } from "@/shared/components/data-table";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { Segmented } from "@/shared/components/segmented";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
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
import { formatCompact, formatINR, formatNumber, percent, scoopsToRupees } from "@/lib/format";
import { type Period, type Region } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const targetConfig = {
  target: { label: "Target", color: "var(--chart-5)" },
  placements: { label: "Placements", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function RegionsPage() {
  const { regions, settings } = useStore();
  const [period, setPeriod] = useState<Period>("season");
  const [detailId, setDetailId] = useState<string | null>(null);

  const detail = regions.find((region) => region.id === detailId);
  const periodLabel = period === "season" ? "Season to date" : "December 2026";

  const chartData = regions.map((region) => {
    const s = region[period];
    return { name: region.name, target: s.target, placements: s.placements };
  });

  const columns: Column<Region>[] = [
    {
      key: "region",
      header: "Region",
      sortValue: (r) => r.name,
      cell: (r) => (
        <div>
          <p className="font-semibold">{r.name}</p>
          <p className="text-xs text-muted-foreground">{r.rsm}</p>
        </div>
      ),
    },
    {
      key: "target",
      header: "Target",
      align: "right",
      sortValue: (r) => r[period].target,
      cell: (r) => formatNumber(r[period].target),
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
      header: "Achievement",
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
  ];

  return (
    <>
      <PageHeader
        title="Regions"
        description={`${periodLabel} · Performance and targets across six regions`}
      >
        <Segmented
          label="Period"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "season", label: "Season" },
            { value: "december", label: "December" },
          ]}
        />
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {regions.map((region) => {
          const s = region[period];
          const value = percent(s.placements, s.target);
          return (
            <button
              key={region.id}
              type="button"
              onClick={() => setDetailId(region.id)}
              className="cursor-pointer rounded-xl border bg-card p-5 text-left shadow-card transition-shadow hover:shadow-raised focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-bold tracking-tight">{region.name}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="size-3.5" aria-hidden="true" />
                    {region.hub} · {region.rsm}
                  </p>
                </div>
                <StatusBadge tone={achievementTone(value)}>{value}% of target</StatusBadge>
              </div>
              <p className="mt-4 text-2xl font-bold tabular-nums">
                {formatNumber(s.placements)}{" "}
                <span className="text-sm font-medium text-muted-foreground">
                  / {formatNumber(s.target)}
                </span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${Math.min(100, value)}%` }}
                />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">Target</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                    {formatNumber(s.target)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Users</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                    {formatNumber(region.users)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Scoops</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums">
                    {formatCompact(s.scoopsIssued)}
                  </dd>
                </div>
              </dl>
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        <SectionCard
          title="Placements vs target"
          description={`Regional comparison, ${periodLabel.toLowerCase()}.`}
        >
          <ChartContainer config={targetConfig} className="aspect-auto h-[280px] w-full">
            <BarChart data={chartData} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={48}
                tickFormatter={(value: number) => formatNumber(value)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar
                dataKey="target"
                fill="var(--color-target)"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="placements"
                fill="var(--color-placements)"
                radius={[4, 4, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ChartContainer>
        </SectionCard>
      </div>

      <SectionCard
        className="mt-4"
        title="Regional comparison"
        description="Click a row for the region's detail."
      >
        <DataTable
          data={regions}
          columns={columns}
          rowKey={(r) => r.id}
          searchText={(r) => `${r.name} ${r.rsm} ${r.hub}`}
          searchPlaceholder="Search regions"
          onRowClick={(r) => setDetailId(r.id)}
          initialSort={{ key: "achievement", dir: "desc" }}
          exportName={`regions-${period}`}
        />
      </SectionCard>

      <Dialog
        open={Boolean(detail)}
        onOpenChange={(open) => (open ? undefined : setDetailId(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          {detail ? (
            <>
              <DialogHeader>
                <DialogTitle>{detail.name} region</DialogTitle>
                <DialogDescription>
                  {detail.hub} hub · RSM {detail.rsm} · {formatNumber(detail.users)} users
                </DialogDescription>
              </DialogHeader>
              <dl className="mt-4 grid grid-cols-2 gap-3">
                {[
                  { label: "Placements", value: formatNumber(detail[period].placements) },
                  { label: "Target", value: formatNumber(detail[period].target) },
                  { label: "Scoops issued", value: formatCompact(detail[period].scoopsIssued) },
                  {
                    label: "Liability",
                    value: formatINR(
                      scoopsToRupees(
                        detail[period].scoopsIssued - detail[period].scoopsRedeemed,
                        settings.scoopsPerRupee,
                      ),
                    ),
                  },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">{item.label}</dt>
                    <dd className="mt-1 text-lg font-bold tabular-nums">{item.value}</dd>
                  </div>
                ))}
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
