import {
  AlertTriangle,
  BellRing,
  Coins,
  Download,
  Flag,
  MoreHorizontal,
  Send,
  Star,
  Target,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { MemberDetailSheet } from "@/asm/components/member-detail-sheet";
import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { Segmented } from "@/shared/components/segmented";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { downloadCsv } from "@/lib/export";
import { formatCompact, formatNumber, percent } from "@/lib/format";
import {
  computeUserScoopStats,
  computeWeeklyDecember,
  getLeafFieldUsers,
  getUserRollup,
} from "@/lib/metrics";
import { type TeamUser } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const weeklyChartConfig = {
  actual: { label: "Placements", color: "var(--chart-1)" },
} satisfies ChartConfig;

interface TeamPerfRow {
  user: TeamUser;
  placed: number;
  target: number;
  achievement: number;
  stones: number;
}

export function AsmDashboardPage() {
  const { users, ledger, activeAsmId, nudges, setNudges, settings } = useStore();

  const [period, setPeriod] = useState<"december" | "season">("december");
  const [roleFilter, setRoleFilter] = useState("all");
  const [memberFilter, setMemberFilter] = useState("all");
  const [selectedMember, setSelectedMember] = useState<TeamUser | null>(null);
  const [teamNudgeOpen, setTeamNudgeOpen] = useState(false);

  const asmUsers = useMemo(() => users.filter((u) => u.role === "ASM"), [users]);
  const activeAsm = asmUsers.find((a) => a.id === activeAsmId) ?? asmUsers[0]!;

  // All field team members reporting to active ASM (from shared store.users)
  const asmTeam = useMemo(
    () =>
      users.filter(
        (u) =>
          u.asm === activeAsm.name &&
          (u.role === "CSO / SE / CSE" || u.role === "RSSM" || u.role === "BDA"),
      ),
    [users, activeAsm.name],
  );

  // Filtered team members
  const filteredTeam = useMemo(
    () =>
      asmTeam.filter(
        (u) =>
          (roleFilter === "all" || u.role === roleFilter) &&
          (memberFilter === "all" || u.id === memberFilter),
      ),
    [asmTeam, roleFilter, memberFilter],
  );

  const teamRows = useMemo<TeamPerfRow[]>(() => {
    return filteredTeam.map((user) => {
      const rollup = getUserRollup(user, users, period === "december" ? "2026-12" : undefined);
      const placed = rollup.placements;
      const target = rollup.target;

      return {
        user,
        placed,
        target,
        achievement: percent(placed, target),
        stones: user.stonesUnlocked ?? 0,
      };
    });
  }, [filteredTeam, users, period]);

  // Dynamic KPIs from shared mock data (avoid double-counting BDA/CSO over RSSM)
  const kpiLeafUsers = useMemo(() => getLeafFieldUsers(filteredTeam), [filteredTeam]);
  const decPlaced = kpiLeafUsers.reduce(
    (sum, u) => sum + getUserRollup(u, users, "2026-12").placements,
    0,
  );
  const decTarget = kpiLeafUsers.reduce(
    (sum, u) => sum + getUserRollup(u, users, "2026-12").target,
    0,
  );
  const seasonPlaced = kpiLeafUsers.reduce((sum, u) => sum + getUserRollup(u, users).placements, 0);
  const seasonTarget = kpiLeafUsers.reduce((sum, u) => sum + getUserRollup(u, users).target, 0);

  const filteredIds = useMemo(() => new Set(filteredTeam.map((u) => u.id)), [filteredTeam]);
  const scoopStatsMap = useMemo(() => computeUserScoopStats(ledger), [ledger]);
  let teamScoopsEarned = 0;
  let teamScoopsRedeemed = 0;
  for (const id of filteredIds) {
    const s = scoopStatsMap.get(id);
    if (!s) continue;
    teamScoopsEarned += s.earned;
    teamScoopsRedeemed += s.redeemed;
  }
  const teamScoopsBalance = Math.max(0, teamScoopsEarned - teamScoopsRedeemed);

  // Weekly placements chart derived from filtered team's December placements
  const weeklyData = useMemo(() => {
    return computeWeeklyDecember(kpiLeafUsers).map((w) => ({
      week: w.week,
      actual: w.placements,
    }));
  }, [kpiLeafUsers]);

  // Needs Attention counts
  const membersBelow60 = teamRows.filter((r) => percent(r.user.placed, r.user.target) < 60).length;

  const handleExport = () => {
    downloadCsv(
      `asm-${activeAsm.territory.toLowerCase().replace(/\s+/g, "-")}-${period}`,
      ["Name", "Code", "Role", "Placed", "Target", "Target %", "Stones", "Scoops Balance"],
      teamRows.map((r) => [
        r.user.name,
        r.user.empCode,
        r.user.role,
        r.placed,
        r.target,
        r.achievement,
        `${r.stones}/3`,
        r.user.scoops,
      ]),
    );
    toast.success("ASM team performance exported to CSV.");
  };

  const handleSendTeamNudge = () => {
    const now = new Date();
    const stamp = `${now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, ${now.toTimeString().slice(0, 5)}`;
    setNudges((prev) => [
      {
        id: `NDG-${102 + nudges.length}`,
        asmId: activeAsm.id,
        asmName: activeAsm.name,
        targetType: "team",
        userId: null,
        targetName: `${activeAsm.territory} Team (${filteredTeam.length} members)`,
        message: "Team reminder: focus on pending placements and monthly targets.",
        createdAt: stamp,
      },
      ...prev,
    ]);
    setTeamNudgeOpen(false);
    toast.success(`Team nudge recorded for ${activeAsm.territory} (demo mode — no push sent).`);
  };

  const columns: Column<TeamPerfRow>[] = [
    {
      key: "name",
      header: "Member",
      sortValue: (r) => r.user.name,
      className: "min-w-[140px]",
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
      key: "achievement",
      header: "Target %",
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
      key: "placed",
      header: "Placed / Target",
      align: "right",
      sortValue: (r) => r.placed,
      className: "whitespace-nowrap tabular-nums",
      cell: (r) => `${formatNumber(r.placed)} / ${formatNumber(r.target)}`,
    },
    {
      key: "stones",
      header: "Stones",
      align: "right",
      sortValue: (r) => r.stones,
      className: "whitespace-nowrap",
      cell: (r) => (
        <span className="inline-flex items-center gap-1 font-medium tabular-nums">
          <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
          {r.stones}/3
        </span>
      ),
    },
    {
      key: "scoops",
      header: "Scoops bal.",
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
        title="ASM Dashboard"
        description={`${activeAsm.name} · ${activeAsm.territory} (${activeAsm.region}) · ${settings.seasonName}`}
      >
        <Segmented
          label="Period"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "december", label: "December 2026" },
            { value: "season", label: "Season" },
          ]}
        />
        <FilterSelect
          label="Role"
          value={roleFilter}
          onChange={(val) => {
            setRoleFilter(val);
            setMemberFilter("all");
          }}
          options={[
            { value: "all", label: "All Roles" },
            { value: "CSO / SE / CSE", label: "CSO / SE / CSE" },
            { value: "RSSM", label: "RSSM" },
            { value: "BDA", label: "BDA" },
          ]}
          className="w-full sm:w-[130px]"
        />
        <FilterSelect
          label="Team member"
          value={memberFilter}
          onChange={setMemberFilter}
          options={[
            { value: "all", label: "All Members" },
            ...asmTeam
              .filter((u) => roleFilter === "all" || u.role === roleFilter)
              .map((u) => ({ value: u.id, label: u.name })),
          ]}
          className="w-full sm:w-[175px]"
        />
        <Button onClick={handleExport} className="w-full sm:w-auto">
          <Download aria-hidden="true" />
          Export to Excel
        </Button>
      </PageHeader>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        <KpiCard
          icon={Target}
          tone="danger"
          label="December Placements"
          value={`${formatNumber(decPlaced)} / ${formatNumber(decTarget)}`}
          progress={percent(decPlaced, decTarget)}
          hint={`${percent(decPlaced, decTarget)}% achieved · ${Math.max(0, decTarget - decPlaced)} to go`}
        />
        <KpiCard
          icon={Flag}
          tone="info"
          label="Season Placements"
          value={`${formatNumber(seasonPlaced)} / ${formatNumber(seasonTarget)}`}
          progress={percent(seasonPlaced, seasonTarget)}
          hint={`${percent(seasonPlaced, seasonTarget)}% achieved`}
        />
        <KpiCard
          icon={Coins}
          tone="danger"
          label="Team Scoops Earned"
          value={formatCompact(teamScoopsEarned)}
          hint={`${formatCompact(teamScoopsRedeemed)} redeemed · ${formatCompact(teamScoopsBalance)} balance`}
        />
      </div>

      {/* Team Performance + Weekly Placements Chart */}
      <div className="mt-4 grid gap-3.5 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Team performance"
          description="Sorted by target achievement %. Click any row or View to inspect Scoop history."
        >
          <DataTable
            data={teamRows}
            columns={columns}
            rowKey={(r) => r.user.id}
            searchText={(r) => `${r.user.name} ${r.user.empCode} ${r.user.role}`}
            searchPlaceholder="Search team member"
            onRowClick={(r) => setSelectedMember(r.user)}
            initialSort={{ key: "achievement", dir: "desc" }}
            pageSize={8}
            emptyMessage="No team members match your selected filters."
          />
        </SectionCard>

        <SectionCard
          title="Weekly placements · December"
          description="Weekly placement distribution across W1–W4 for the selected team scope."
        >
          <ChartContainer config={weeklyChartConfig} className="aspect-auto h-[240px] w-full">
            <BarChart data={weeklyData} margin={{ left: 0, right: 8, top: 20 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis
                tickLine={false}
                axisLine={false}
                width={38}
                tickFormatter={(v: number) => formatNumber(v)}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar
                dataKey="actual"
                fill="var(--color-actual)"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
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
      </div>

      {/* Needs Attention */}
      <div className="mt-4">
        <SectionCard
          title="Needs attention"
          description="Priority follow-ups for target gaps and team reminders."
        >
          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-lg border p-3.5">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-warning-soft text-warning">
                  <AlertTriangle className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold">
                    {formatNumber(membersBelow60)} team{" "}
                    {membersBelow60 === 1 ? "member" : "members"} below 60% of target
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Sorted at the bottom of the Team Performance table.
                  </p>
                </div>
              </div>
              <StatusBadge tone={membersBelow60 > 0 ? "warning" : "success"} dot={false}>
                {membersBelow60 > 0 ? "Follow up" : "On track"}
              </StatusBadge>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border p-3.5">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                  <BellRing className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-semibold">Team placement reminder</p>
                  <p className="text-xs text-muted-foreground">
                    Send a demo team nudge to remind members of monthly targets.
                  </p>
                </div>
              </div>
              <Button size="sm" onClick={() => setTeamNudgeOpen(true)}>
                <Send aria-hidden="true" />
                Send Nudge
              </Button>
            </div>
          </div>
        </SectionCard>
      </div>

      <MemberDetailSheet member={selectedMember} onClose={() => setSelectedMember(null)} />

      <AlertDialog open={teamNudgeOpen} onOpenChange={setTeamNudgeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <BellRing className="size-4 text-primary" aria-hidden="true" />
              Send Team Nudge?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Demo simulation only — records a team nudge for {activeAsm.territory} (
              {filteredTeam.length} members) in session state. No real push notification is sent.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleSendTeamNudge}>Confirm Nudge</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
