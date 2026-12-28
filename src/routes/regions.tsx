import { createFileRoute } from "@tanstack/react-router";
import { MapPin, Pencil } from "lucide-react";
import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { DataTable, type Column } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { SectionCard } from "@/components/section-card";
import { Segmented } from "@/components/segmented";
import { achievementTone, StatusBadge, toneTextClass } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { formatCompact, formatINR, formatNumber, percent, scoopsToRupees } from "@/lib/format";
import { billedAny } from "@/lib/metrics";
import { asms, type Period, type Region } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/regions")({
  head: () => ({
    meta: [
      { title: "Regions · SCOOP CLUB HO Admin" },
      { name: "description", content: "Regional performance, targets, billing and comparisons across the six SCOOP CLUB regions." },
      { property: "og:title", content: "Regions · SCOOP CLUB HO Admin" },
      { property: "og:description", content: "Regional performance, targets, billing and comparisons across the six SCOOP CLUB regions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegionsPage,
});

const targetConfig = {
  target: { label: "Target", color: "var(--chart-5)" },
  placements: { label: "Placements", color: "var(--chart-1)" },
} satisfies ChartConfig;

const billingConfig = {
  billed8k: { label: "Billed ₹8K & above", color: "var(--chart-2)" },
  billedBelow: { label: "Billed below ₹8K", color: "var(--chart-4)" },
  unbilled: { label: "Placed, not billed", color: "var(--chart-3)" },
} satisfies ChartConfig;

function RegionsPage() {
  const { regions, setRegions } = useStore();
  const [period, setPeriod] = useState<Period>("season");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editing, setEditing] = useState<Region | null>(null);
  const [targetInput, setTargetInput] = useState("");

  const detail = regions.find((region) => region.id === detailId);
  const periodLabel = period === "season" ? "Season to date" : "December 2026";

  const chartData = regions.map((region) => {
    const s = region[period];
    return { name: region.name, target: s.target, placements: s.placements, billed8k: s.billed8k, billedBelow: billedAny(s) - s.billed8k, unbilled: s.unbilled };
  });

  const openEdit = (region: Region) => {
    setEditing(region);
    setTargetInput(String(region[period].target));
  };

  const saveTarget = () => {
    const value = Number(targetInput);
    if (!editing || !Number.isFinite(value) || value <= 0) {
      toast.error("Enter a target greater than zero.");
      return;
    }
    setRegions((prev) => prev.map((region) => (region.id === editing.id ? { ...region, [period]: { ...region[period], target: Math.round(value) } } : region)));
    toast.success(`${editing.name} ${period === "season" ? "season" : "December"} target updated`);
    setEditing(null);
  };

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
    { key: "target", header: "Target", align: "right", sortValue: (r) => r[period].target, cell: (r) => formatNumber(r[period].target) },
    { key: "placements", header: "Placements", align: "right", sortValue: (r) => r[period].placements, cell: (r) => formatNumber(r[period].placements) },
    {
      key: "achievement",
      header: "Achievement",
      align: "right",
      sortValue: (r) => percent(r[period].placements, r[period].target),
      cell: (r) => {
        const value = percent(r[period].placements, r[period].target);
        return <span className={cn("font-semibold", toneTextClass(achievementTone(value)))}>{value}%</span>;
      },
    },
    { key: "billed", header: "Billed (any)", align: "right", sortValue: (r) => billedAny(r[period]), cell: (r) => formatNumber(billedAny(r[period])) },
    { key: "billed8k", header: "Billed ₹8K+", align: "right", sortValue: (r) => r[period].billed8k, cell: (r) => formatNumber(r[period].billed8k) },
    { key: "unbilled", header: "Unbilled", align: "right", sortValue: (r) => r[period].unbilled, cell: (r) => formatNumber(r[period].unbilled) },
    { key: "scoops", header: "Scoops issued", align: "right", sortValue: (r) => r[period].scoopsIssued, cell: (r) => formatCompact(r[period].scoopsIssued) },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(event) => {
            event.stopPropagation();
            openEdit(r);
          }}
        >
          <Pencil aria-hidden="true" />
          Edit target
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Regions" description={`${periodLabel} · Performance, targets and billing across six regions`}>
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
                {formatNumber(s.placements)} <span className="text-sm font-medium text-muted-foreground">/ {formatNumber(s.target)}</span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, value)}%` }} />
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-2 text-xs">
                <div>
                  <dt className="text-muted-foreground">Billed</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums">{percent(billedAny(s), s.placements)}%</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Unbilled</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums">{formatNumber(s.unbilled)}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Scoops</dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums">{formatCompact(s.scoopsIssued)}</dd>
                </div>
              </dl>
            </button>
          );
        })}
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <SectionCard title="Placements vs target" description={`Regional comparison, ${periodLabel.toLowerCase()}.`}>
          <ChartContainer config={targetConfig} className="aspect-auto h-[280px] w-full">
            <BarChart data={chartData} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(value: number) => formatNumber(value)} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="target" fill="var(--color-target)" radius={[4, 4, 0, 0]} maxBarSize={28} />
              <Bar dataKey="placements" fill="var(--color-placements)" radius={[4, 4, 0, 0]} maxBarSize={28} />
            </BarChart>
          </ChartContainer>
        </SectionCard>
        <SectionCard title="Billing mix" description="How placed outlets split by billing status.">
          <ChartContainer config={billingConfig} className="aspect-auto h-[280px] w-full">
            <BarChart data={chartData} margin={{ left: 0, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={(value: number) => formatNumber(value)} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="billed8k" stackId="billing" fill="var(--color-billed8k)" maxBarSize={36} />
              <Bar dataKey="billedBelow" stackId="billing" fill="var(--color-billedBelow)" maxBarSize={36} />
              <Bar dataKey="unbilled" stackId="billing" fill="var(--color-unbilled)" radius={[4, 4, 0, 0]} maxBarSize={36} />
            </BarChart>
          </ChartContainer>
        </SectionCard>
      </div>

      <SectionCard className="mt-4" title="Regional comparison" description="Click a row for the region's detail. Targets can be edited.">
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

      <Sheet open={Boolean(detail)} onOpenChange={(open) => (open ? undefined : setDetailId(null))}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          {detail ? (
            <>
              <SheetHeader>
                <SheetTitle>{detail.name} region</SheetTitle>
                <SheetDescription>
                  {detail.hub} hub · RSM {detail.rsm} · {formatNumber(detail.users)} users
                </SheetDescription>
              </SheetHeader>
              <dl className="mt-6 grid grid-cols-2 gap-3">
                {[
                  { label: "Placements", value: formatNumber(detail[period].placements) },
                  { label: "Target", value: formatNumber(detail[period].target) },
                  { label: "Billed (any value)", value: formatNumber(billedAny(detail[period])) },
                  { label: "Billed ₹8K & above", value: formatNumber(detail[period].billed8k) },
                  { label: "Scoops issued", value: formatCompact(detail[period].scoopsIssued) },
                  { label: "Liability", value: formatINR(scoopsToRupees(detail[period].scoopsIssued - detail[period].scoopsRedeemed)) },
                ].map((item) => (
                  <div key={item.label} className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">{item.label}</dt>
                    <dd className="mt-1 text-lg font-bold tabular-nums">{item.value}</dd>
                  </div>
                ))}
              </dl>
              <h3 className="mt-6 text-sm font-semibold">ASMs in this region</h3>
              <ul className="mt-2 divide-y rounded-lg border">
                {asms
                  .filter((asm) => asm.region === detail.name)
                  .map((asm) => (
                    <li key={asm.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{asm.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {asm.territory} · {asm.league}
                        </p>
                      </div>
                      <span className={cn("text-sm font-bold tabular-nums", toneTextClass(achievementTone(asm.achievement)))}>{asm.achievement}%</span>
                    </li>
                  ))}
              </ul>
              <Button className="mt-6 w-full" variant="outline" onClick={() => openEdit(detail)}>
                <Pencil aria-hidden="true" />
                Edit target
              </Button>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => (open ? undefined : setEditing(null))}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Edit {editing?.name} target</DialogTitle>
            <DialogDescription>{period === "season" ? "Season placement target." : "December placement target."}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="region-target">Placement target</Label>
            <Input id="region-target" type="number" min={1} value={targetInput} onChange={(event) => setTargetInput(event.target.value)} />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button onClick={saveTarget}>Save target</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
