import { CheckCircle2, Flag, MoreHorizontal, Star, TrendingUp, Users } from "lucide-react";
import { useMemo, useState } from "react";

import { MemberDetailSheet } from "@/asm/components/member-detail-sheet";
import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatNumber, percent } from "@/lib/format";
import { type TeamUser } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface AsmTeamRow {
  user: TeamUser;
  achievement: number;
  stones: number;
}

export function AsmTeamPage() {
  const { users, activeAsmId } = useStore();

  const [roleFilter, setRoleFilter] = useState("all");
  const [perfFilter, setPerfFilter] = useState("all");
  const [selectedMember, setSelectedMember] = useState<TeamUser | null>(null);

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
    return asmTeam.map((user) => ({
      user,
      achievement: percent(user.placed, user.target),
      stones: user.stonesUnlocked ?? 0,
    }));
  }, [asmTeam]);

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
  const totalPlacements = asmTeam.reduce((sum, u) => sum + u.placed, 0);
  const totalTarget = asmTeam.reduce((sum, u) => sum + u.target, 0);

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
      header: "Dec Target",
      align: "right",
      sortValue: (r) => r.user.target,
      className: "whitespace-nowrap tabular-nums",
      cell: (r) => formatNumber(r.user.target),
    },
    {
      key: "placed",
      header: "Dec Placements",
      align: "right",
      sortValue: (r) => r.user.placed,
      className: "whitespace-nowrap tabular-nums font-medium",
      cell: (r) => formatNumber(r.user.placed),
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
    {
      key: "actions",
      header: "",
      align: "right",
      className: "whitespace-nowrap",
      cell: (r) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={`Actions for ${r.user.name}`}
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setSelectedMember(r.user)}>
              View details
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Team Members"
        description={`${activeAsm.name} · ${activeAsm.territory} (${activeAsm.region}) · Field team directory and performance`}
      />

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
          hint="December average across team"
        />
        <KpiCard
          icon={Flag}
          tone="danger"
          label="Total Placements"
          value={formatNumber(totalPlacements)}
          hint={`${percent(totalPlacements, totalTarget)}% of ${formatNumber(totalTarget)} Dec target`}
        />
      </div>

      <SectionCard
        className="mt-6 [&_.overflow-x-auto]:pb-1 [&_.overflow-x-auto]:[scrollbar-width:thin]"
        title="Team performance directory"
        description="Click any row or View details to inspect Scoop history and send a Nudge."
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
