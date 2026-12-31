import { Trophy, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { SectionCard } from "@/shared/components/section-card";
import { Segmented } from "@/shared/components/segmented";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatNumber, percent } from "@/lib/format";
import { buildPeriodOptionsFromSeasons, getUserRollup } from "@/lib/metrics";
import { type TeamUser, type TrackedMonthKey } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

type RoleTab = "RSSM" | "BDA" | "CSO_SE_CSE";
type ScopeView = "regional" | "national";

interface LeaderboardRow {
  rank: number;
  user: TeamUser;
  placements: number;
  target: number;
  achievement: number;
  isOwnTeam: boolean;
}

interface LeaderboardsViewProps {
  mode: "ho" | "asm";
  asmName?: string;
  asmRegion?: string;
}

export function LeaderboardsView({ mode, asmName, asmRegion }: LeaderboardsViewProps) {
  const { users, regions, seasons } = useStore();

  const monthOptions = useMemo(
    () => buildPeriodOptionsFromSeasons(seasons).filter((o) => o.kind === "month"),
    [seasons],
  );
  const defaultMonth = monthOptions[monthOptions.length - 1]?.value ?? "2027-04";

  const [roleTab, setRoleTab] = useState<RoleTab>("RSSM");
  const [scope, setScope] = useState<ScopeView>("regional");
  const [month, setMonth] = useState<string>(defaultMonth);
  const [regionFilter, setRegionFilter] = useState<string>(
    mode === "asm" && asmRegion ? asmRegion : "all",
  );

  const activeRegion = mode === "asm" && asmRegion ? asmRegion : regionFilter;
  const activeMonth = monthOptions.some((m) => m.value === month) ? month : defaultMonth;
  const monthMeta = monthOptions.find((m) => m.value === activeMonth) ?? monthOptions[0];

  const rows = useMemo<LeaderboardRow[]>(() => {
    const roleMatched = users.filter((u) => {
      if (roleTab === "RSSM") return u.role === "RSSM";
      if (roleTab === "BDA") return u.role === "BDA";
      return u.role === "CSO / SE / CSE";
    });

    const regionMatched =
      scope === "regional" && activeRegion !== "all"
        ? roleMatched.filter((u) => u.region === activeRegion)
        : roleMatched;

    const computed = regionMatched.map((user) => {
      const rollup = getUserRollup(
        user,
        users,
        scope === "regional" ? (activeMonth as TrackedMonthKey) : undefined,
      );
      const placements = rollup.placements;
      const target = rollup.target;
      const achievement = target > 0 ? percent(placements, target) : 0;

      return {
        rank: 0,
        user,
        placements,
        target,
        achievement,
        isOwnTeam: Boolean(asmName && user.asm === asmName),
      };
    });

    computed.sort((a, b) => {
      if (b.achievement !== a.achievement) return b.achievement - a.achievement;
      if (b.placements !== a.placements) return b.placements - a.placements;
      return a.user.name.localeCompare(b.user.name);
    });

    return computed.map((item, idx) => ({ ...item, rank: idx + 1 }));
  }, [users, roleTab, scope, activeRegion, activeMonth, asmName]);

  const columns: Column<LeaderboardRow>[] = [
    {
      key: "rank",
      header: "Rank",
      sortValue: (r) => r.rank,
      className: "whitespace-nowrap",
      cell: (r) => (
        <span
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-full text-xs font-bold tabular-nums",
            r.rank <= 3 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
          )}
        >
          {r.rank}
        </span>
      ),
    },
    {
      key: "name",
      header: "Employee Name",
      sortValue: (r) => r.user.name,
      cell: (r) => (
        <div className="flex flex-wrap items-center gap-2">
          <div>
            <p className="font-semibold">{r.user.name}</p>
            <p className="font-mono text-xs text-muted-foreground">{r.user.empCode}</p>
          </div>
          {mode === "asm" && scope === "national" && r.isOwnTeam ? (
            <StatusBadge tone="danger" dot={false}>
              <Users className="size-3" aria-hidden="true" />
              Your Team
            </StatusBadge>
          ) : null}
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
      header: "Placements",
      align: "right",
      sortValue: (r) => r.placements,
      cell: (r) => formatNumber(r.placements),
    },
    {
      key: "target",
      header: "Target",
      align: "right",
      sortValue: (r) => r.target,
      cell: (r) => formatNumber(r.target),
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

  const ownTeamCount = rows.filter((r) => r.isOwnTeam).length;

  return (
    <SectionCard
      title="Leaderboards"
      description={
        scope === "regional"
          ? `Regional monthly leaderboard (${monthMeta?.label ?? activeMonth}) · Achievement % = Placements / Own Target × 100.`
          : "National whole-programme leaderboard across all regions · Achievement % = Placements / Own Target × 100."
      }
      action={
        <Segmented
          label="Leaderboard scope"
          value={scope}
          onChange={setScope}
          options={[
            { value: "regional", label: "Regional" },
            { value: "national", label: "National" },
          ]}
        />
      }
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <Tabs value={roleTab} onValueChange={(v) => setRoleTab(v as RoleTab)}>
          <TabsList>
            <TabsTrigger value="RSSM">RSSM</TabsTrigger>
            <TabsTrigger value="BDA">BDA</TabsTrigger>
            <TabsTrigger value="CSO_SE_CSE">CSO / SE / CSE</TabsTrigger>
          </TabsList>
        </Tabs>

        {mode === "asm" && scope === "national" ? (
          <StatusBadge tone="danger" dot={false}>
            <Trophy className="size-3.5" aria-hidden="true" />
            {ownTeamCount} team member(s) highlighted in national rankings
          </StatusBadge>
        ) : null}
      </div>

      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.user.id}
        searchText={(r) => `${r.user.name} ${r.user.empCode} ${r.user.region}`}
        searchPlaceholder="Search employee or region"
        exportName={`leaderboard-${scope}-${roleTab.toLowerCase()}`}
        emptyMessage="No employees found for the selected role and region."
        toolbar={
          scope === "regional" ? (
            <>
              <FilterSelect
                label="Month"
                value={activeMonth}
                onChange={setMonth}
                options={monthOptions.map((m) => ({ value: m.value, label: m.label }))}
                className="w-full sm:w-[175px]"
              />
              {mode === "ho" ? (
                <FilterSelect
                  label="Region"
                  value={regionFilter}
                  onChange={setRegionFilter}
                  options={[
                    { value: "all", label: "All Regions" },
                    ...regions.map((r) => ({ value: r.name, label: r.name })),
                  ]}
                  className="w-full sm:w-[155px]"
                />
              ) : (
                <StatusBadge
                  tone="neutral"
                  dot={false}
                  className="border border-dashed px-3 py-1.5"
                >
                  Region: {asmRegion}
                </StatusBadge>
              )}
            </>
          ) : null
        }
      />
    </SectionCard>
  );
}
