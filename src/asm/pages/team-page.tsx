import { CheckCircle2, Flag, Star, TrendingUp, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { MemberDetailSheet } from "@/asm/components/member-detail-sheet";
import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
import { formatNumber, percent } from "@/lib/format";
import { computePeriodOverview, getLeafFieldUsers, getUserRollup } from "@/lib/metrics";
import { type TeamUser, type TrackedMonthKey } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface AsmTeamRow {
  user: TeamUser;
  placed: number;
  target: number;
  achievement: number;
  stones: number;
}

export function AsmTeamPage() {
  const { regions, users, ledger, seasons, activeAsmId, settings } = useStore();

  const [periodValue, setPeriodValue] = useState<string | undefined>(undefined);
  const [roleFilter, setRoleFilter] = useState("all");
  const [perfFilter, setPerfFilter] = useState("all");
  const [selectedMember, setSelectedMember] = useState<TeamUser | null>(null);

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

  const allRows = useMemo<AsmTeamRow[]>(() => {
    return asmTeam.map((user) => {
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
        stones: user.stonesUnlocked ?? 0,
      };
    });
  }, [asmTeam, users, selectedMonths]);

  const filteredRows = useMemo(() => {
    return allRows.filter((row) => {
      if (roleFilter !== "all" && row.user.role !== roleFilter) return false;
      if (perfFilter === "on-track" && row.achievement < 90) return false;
      if (perfFilter === "mid" && (row.achievement < 60 || row.achievement >= 90)) return false;
      if (perfFilter === "below-60" && row.achievement >= 60) return false;
      return true;
    });
  }, [allRows, roleFilter, perfFilter]);

  const totalMembers = asmTeam.length;
  const activeMembers = asmTeam.filter((u) => u.status === "Active").length;
  const avgAchievement =
    totalMembers === 0
      ? 0
      : Math.round(allRows.reduce((sum, r) => sum + r.achievement, 0) / totalMembers);
  const leafTeam = useMemo(() => getLeafFieldUsers(asmTeam), [asmTeam]);
  const totalPlacements = leafTeam.reduce((sum, u) => {
    let total = 0;
    for (const mk of selectedMonths) {
      total += getUserRollup(u, users, mk as TrackedMonthKey).placements;
    }
    return sum + total;
  }, 0);
  const totalTarget = leafTeam.reduce((sum, u) => {
    let total = 0;
    for (const mk of selectedMonths) {
      total += getUserRollup(u, users, mk as TrackedMonthKey).target;
    }
    return sum + total;
  }, 0);

  const columns: Column<AsmTeamRow>[] = [
    {
      key: "name",
      header: "Member Name",
      sortValue: (r) => r.user.name,
      className: "min-w-[180px]",
      cell: (r) => (
        <div className="flex items-center gap-2.5">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              r.user.status === "Active"
                ? "bg-success"
                : r.user.status === "Pending"
                  ? "bg-warning"
                  : "bg-muted-foreground",
            )}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="truncate font-semibold">{r.user.name}</p>
            <p className="text-xs text-muted-foreground">{r.user.empCode}</p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      sortValue: (r) => r.user.role,
      className: "whitespace-nowrap",
      cell: (r) => (
        <StatusBadge tone="neutral" dot={false}>
          {r.user.role}
        </StatusBadge>
      ),
    },
    {
      key: "target",
      header: "Target",
      align: "right",
      sortValue: (r) => r.target,
      className: "whitespace-nowrap tabular-nums",
      cell: (r) => formatNumber(r.target),
    },
    {
      key: "placed",
      header: "Placements",
      align: "right",
      sortValue: (r) => r.placed,
      className: "whitespace-nowrap tabular-nums font-medium",
      cell: (r) => formatNumber(r.placed),
    },
    {
      key: "achievement",
      header: "Achievement %",
      align: "right",
      sortValue: (r) => r.achievement,
      className: "whitespace-nowrap",
      cell: (r) => (
        <span
          className={cn("font-bold tabular-nums", toneTextClass(achievementTone(r.achievement)))}
        >
          {r.achievement}%
        </span>
      ),
    },
    {
      key: "stones",
      header: "Stones Unlocked",
      align: "right",
      sortValue: (r) => r.stones,
      className: "whitespace-nowrap",
      cell: (r) => (
        <span className="inline-flex items-center gap-1 font-medium tabular-nums">
          <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
          {r.stones} / 3
        </span>
      ),
    },
    {
      key: "scoops",
      header: "Scoops Balance",
      align: "right",
      sortValue: (r) => r.user.scoops,
      className: "whitespace-nowrap font-semibold",
      cell: (r) => formatNumber(r.user.scoops),
    },
  ];

  return (
    <>
      <PageHeader
        title="Team Members"
        description={`${activeAsm.name} · ${activeAsm.territory} (${activeAsm.region}) · ${periodLabel}`}
      >
        <FilterSelect
          label="Period"
          value={periodFilter}
          onChange={setPeriodValue}
          options={periodOptions.map((o) => ({ value: o.value, label: o.label }))}
          className="w-full sm:w-[215px]"
        />
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Users}
          tone="neutral"
          label="Total Team Members"
          value={formatNumber(totalMembers)}
          hint={`Assigned to ${activeAsm.territory}`}
        />
        <KpiCard
          icon={CheckCircle2}
          tone="success"
          label="Active Members"
          value={formatNumber(activeMembers)}
          hint={`${percent(activeMembers, totalMembers)}% active in field`}
        />
        <KpiCard
          icon={TrendingUp}
          tone="info"
          label="Average Target Achievement"
          value={`${avgAchievement}%`}
          hint={`${periodLabel} average across team`}
        />
        <KpiCard
          icon={Flag}
          tone="danger"
          label="Total Placements"
          value={formatNumber(totalPlacements)}
          hint={`${percent(totalPlacements, totalTarget)}% of ${formatNumber(totalTarget)} target`}
        />
      </div>

      <SectionCard
        className="mt-6 [&_.overflow-x-auto]:pb-1 [&_.overflow-x-auto]:[scrollbar-width:thin]"
        title="Team performance directory"
        description={`Click any row to inspect Scoop history (${periodLabel}).`}
      >
        <DataTable
          data={filteredRows}
          columns={columns}
          rowKey={(r) => r.user.id}
          searchText={(r) => `${r.user.name} ${r.user.empCode} ${r.user.role}`}
          searchPlaceholder="Search by member name"
          onRowClick={(r) => setSelectedMember(r.user)}
          initialSort={{ key: "achievement", dir: "desc" }}
          exportName={`asm-${activeAsm.territory.toLowerCase().replace(/\s+/g, "-")}-team`}
          emptyMessage="No team members match your filters."
          toolbar={
            <>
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
                className="w-full sm:w-[135px]"
              />
              <FilterSelect
                label="Performance Status"
                value={perfFilter}
                onChange={setPerfFilter}
                options={[
                  { value: "all", label: "All Performance" },
                  { value: "on-track", label: "On Track (90%+)" },
                  { value: "mid", label: "Needs Push (60–89%)" },
                  { value: "below-60", label: "Below 60%" },
                ]}
                className="w-full sm:w-[190px]"
              />
            </>
          }
        />
      </SectionCard>

      <MemberDetailSheet member={selectedMember} onClose={() => setSelectedMember(null)} />
    </>
  );
}
