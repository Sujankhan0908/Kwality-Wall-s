import { Link } from "@tanstack/react-router";
import { AlertTriangle, ArrowRight, Coins, Target, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";

import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatCompact, formatNumber, percent } from "@/lib/format";
import {
  computePeriodOverview,
  formatMonthShortLabel,
  getLeafFieldUsers,
  getUserRollup,
} from "@/lib/metrics";
import { type TeamUser, type TrackedMonthKey } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const placementsChartConfig = {
  actual: { label: "Placements", color: "var(--chart-1)" },
} satisfies ChartConfig;

interface TeamPerfRow {
  user: TeamUser;
  placed: number;
  target: number;
  achievement: number;
}

export function AsmDashboardPage() {
  const { regions, users, ledger, seasons, activeAsmId, settings } = useStore();

  const [periodValue, setPeriodValue] = useState<string | undefined>(undefined);
  const [roleFilter, setRoleFilter] = useState("all");

  const { periodOptions, selectedOption, activeSeason } = computePeriodOverview({
    regions,
    users,
    ledger,
    seasons,
    periodValue,
  });

  const periodFilter = selectedOption?.value ?? "";
  const periodLabel = selectedOption?.label ?? activeSeason?.name ?? settings.seasonName;
  const selectedMonths = useMemo(() => selectedOption?.months ?? [], [selectedOption?.months]);
  const monthsSet = useMemo(() => new Set(selectedMonths), [selectedMonths]);

  const asmUsers = useMemo(() => users.filter((u) => u.role === "ASM"), [users]);
  const activeAsm = asmUsers.find((a) => a.id === activeAsmId) ?? asmUsers[0]!;

  const asmTeam = useMemo(
    () =>
      users.filter(
        (u) =>
          u.asm === activeAsm.name &&
          (u.role === "CSO / SE / CSE" || u.role === "RSSM" || u.role === "BDA"),
      ),
    [users, activeAsm.name],
  );

  const filteredTeam = useMemo(
    () => asmTeam.filter((u) => roleFilter === "all" || u.role === roleFilter),
    [asmTeam, roleFilter],
  );

  const teamRows = useMemo<TeamPerfRow[]>(() => {
    return filteredTeam.map((user) => {
      let placed = 0;
      let target = 0;
      for (const mk of selectedMonths) {
        const rollup = getUserRollup(user, users, mk as TrackedMonthKey);
        placed += rollup.placements;
        target += rollup.target;
      }

      return {
        user,
        placed,
        target,
        achievement: percent(placed, target),
      };
    });
  }, [filteredTeam, users, selectedMonths]);

  const kpiLeafUsers = useMemo(() => getLeafFieldUsers(filteredTeam), [filteredTeam]);
  const periodPlaced = kpiLeafUsers.reduce((sum, u) => {
    let total = 0;
    for (const mk of selectedMonths) {
      total += getUserRollup(u, users, mk as TrackedMonthKey).placements;
    }
    return sum + total;
  }, 0);
  const periodTarget = kpiLeafUsers.reduce((sum, u) => {
    let total = 0;
    for (const mk of selectedMonths) {
      total += getUserRollup(u, users, mk as TrackedMonthKey).target;
    }
    return sum + total;
  }, 0);

  const totalMembers = filteredTeam.length;
  const activeMembers = filteredTeam.filter((u) => u.status === "Active").length;

  const filteredIds = useMemo(() => new Set(filteredTeam.map((u) => u.id)), [filteredTeam]);
  let teamScoopsEarned = 0;
  let teamScoopsRedeemed = 0;
  for (const entry of ledger) {
    if (entry.status !== "Completed" || !filteredIds.has(entry.userId)) continue;
    if (monthsSet.size > 0 && !monthsSet.has(entry.date.slice(0, 7))) continue;
    if (entry.scoops >= 0) teamScoopsEarned += entry.scoops;
    else teamScoopsRedeemed += Math.abs(entry.scoops);
  }
  const teamScoopsBalance = Math.max(0, teamScoopsEarned - teamScoopsRedeemed);

  const chartData = useMemo(() => {
    if (selectedOption?.kind === "month") {
      const w1 = Math.round(periodPlaced * 0.21);
      const w2 = Math.round(periodPlaced * 0.26);
      const w3 = Math.round(periodPlaced * 0.28);
      const w4 = Math.max(0, periodPlaced - w1 - w2 - w3);
      return [
        { label: "Wk 1", actual: w1 },
        { label: "Wk 2", actual: w2 },
        { label: "Wk 3", actual: w3 },
        { label: "Wk 4", actual: w4 },
      ];
    }
    return selectedMonths.map((mk) => {
      let actual = 0;
      for (const u of kpiLeafUsers) {
        actual += getUserRollup(u, users, mk as TrackedMonthKey).placements;
      }
      return {
        label: formatMonthShortLabel(mk),
        actual,
      };
    });
  }, [selectedOption?.kind, periodPlaced, selectedMonths, kpiLeafUsers, users]);

  const below60Rows = useMemo(
    () => teamRows.filter((r) => r.achievement < 60).sort((a, b) => a.achievement - b.achievement),
    [teamRows],
  );

  return (
    <>
      <PageHeader
        title="ASM Dashboard"
        description={`${activeAsm.name} · ${activeAsm.territory} (${activeAsm.region}) · ${activeSeason?.name ?? settings.seasonName}`}
      >
        <FilterSelect
          label="Period"
          value={periodFilter}
          onChange={setPeriodValue}
          options={periodOptions.map((o) => ({ value: o.value, label: o.label }))}
          className="w-full sm:w-[215px]"
        />
        <FilterSelect
          label="Role"
          value={roleFilter}
          onChange={setRoleFilter}
          options={[
            { value: "all", label: "All Roles" },
            { value: "CSO / SE / CSE", label: "CSO / SE / CSE" },
            { value: "RSSM", label: "RSSM" },
            { value: "BDA", label: "BDA" },
          ]}
          className="w-full sm:w-[140px]"
        />
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        <KpiCard
          icon={Target}
          tone="danger"
          label={`${periodLabel} Placements`}
          value={`${formatNumber(periodPlaced)} / ${formatNumber(periodTarget)}`}
          progress={percent(periodPlaced, periodTarget)}
          hint={`${percent(periodPlaced, periodTarget)}% achieved · ${formatNumber(Math.max(0, periodTarget - periodPlaced))} to go`}
        />
        <KpiCard
          icon={Users}
          tone="info"
          label="Active Members"
          value={formatNumber(activeMembers)}
          hint={`${percent(activeMembers, totalMembers)}% of ${formatNumber(totalMembers)} team members`}
        />
        <KpiCard
          icon={Coins}
          tone="danger"
          label="Team Scoops Earned"
          value={formatCompact(teamScoopsEarned)}
          hint={`${formatCompact(teamScoopsRedeemed)} redeemed · ${formatCompact(teamScoopsBalance)} balance`}
        />
      </div>

      <div className="mt-4 grid gap-3.5 lg:grid-cols-3">
        <SectionCard
          className="lg:col-span-2"
          title={
            selectedOption?.kind === "month"
              ? `Weekly placements · ${periodLabel}`
              : `Monthly placements · ${periodLabel}`
          }
          description={
            selectedOption?.kind === "month"
              ? `Weekly placement distribution across W1–W4 for ${periodLabel}.`
              : `Monthly placement distribution for ${periodLabel}.`
          }
        >
          <ChartContainer config={placementsChartConfig} className="aspect-auto h-[250px] w-full">
            <BarChart data={chartData} margin={{ left: 0, right: 8, top: 20 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={42}
                tickFormatter={(v: number) => formatNumber(v)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="actual"
                fill="var(--color-actual)"
                radius={[6, 6, 0, 0]}
                maxBarSize={44}
              >
                <LabelList
                  dataKey="actual"
                  position="top"
                  className="fill-foreground text-xs font-semibold"
                />
              </Bar>
            </BarChart>
          </ChartContainer>
        </SectionCard>

        <SectionCard
          title="Below 60% of target"
          description={`${formatNumber(below60Rows.length)} team ${below60Rows.length === 1 ? "member" : "members"} below 60% for ${periodLabel}.`}
          action={
            <Link
              to="/asm/team"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              Team Members
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          }
        >
          {below60Rows.length === 0 ? (
            <p className="rounded-lg border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
              All team members are at 60% or above.
            </p>
          ) : (
            <ul className="divide-y rounded-lg border">
              {below60Rows.slice(0, 6).map((row) => (
                <li
                  key={row.user.id}
                  className="flex items-center justify-between gap-2 px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-foreground">{row.user.name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {row.user.role} · {formatNumber(row.placed)} / {formatNumber(row.target)}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <AlertTriangle className="size-3.5 text-warning" aria-hidden="true" />
                    <span
                      className={cn(
                        "font-bold tabular-nums",
                        toneTextClass(achievementTone(row.achievement)),
                      )}
                    >
                      {row.achievement}%
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {below60Rows.length > 6 ? (
            <p className="mt-2.5 text-center text-xs text-muted-foreground">
              +{formatNumber(below60Rows.length - 6)} more in{" "}
              <Link to="/asm/team" className="font-semibold text-primary hover:underline">
                Team Members
              </Link>
            </p>
          ) : null}
        </SectionCard>
      </div>
    </>
  );
}
