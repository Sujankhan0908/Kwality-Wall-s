import { BellRing, MapPin, UserCheck, Users } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatNumber, percent } from "@/lib/format";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export function AsmProfilePage() {
  const { activeAsmId, setActiveAsmId, users, nudges } = useStore();
  const asmUsers = useMemo(() => users.filter((u) => u.role === "ASM"), [users]);
  const activeAsm = asmUsers.find((a) => a.id === activeAsmId) ?? asmUsers[0]!;
  const activeAchievement = percent(activeAsm.placed, activeAsm.target);

  const initials = activeAsm.name
    .split(" ")
    .map((part) => part.charAt(0))
    .slice(0, 2)
    .join("");

  const asmTeam = useMemo(
    () =>
      users.filter(
        (u) =>
          u.asm === activeAsm.name &&
          (u.role === "CSO / SE / CSE" || u.role === "RSSM" || u.role === "BDA"),
      ),
    [users, activeAsm.name],
  );

  const totalScoops = asmTeam.reduce((sum, u) => sum + u.scoops, 0);

  const asmNudges = useMemo(
    () => nudges.filter((n) => n.asmId === activeAsm.id),
    [nudges, activeAsm.id],
  );

  const handleSwitchAsm = (newId: string) => {
    const target = asmUsers.find((a) => a.id === newId);
    setActiveAsmId(newId);
    if (target) {
      toast.success(`Switched active ASM to ${target.name} (${target.territory}).`);
    }
  };

  return (
    <>
      <PageHeader
        title="ASM Profile"
        description="Territory assignment, team overview, demo ASM switcher, and session nudge log."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard className="lg:col-span-2" title="Profile & territory assignment">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <span className="inline-flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">{activeAsm.name}</h2>
                <StatusBadge tone="success">Active ASM</StatusBadge>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                  {activeAsm.territory} · {activeAsm.region} Region
                </span>
              </div>
            </div>
            <div className="rounded-lg border bg-[#F5F5F5] px-4 py-2.5 text-center">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Achievement
              </p>
              <p
                className={cn(
                  "text-2xl font-extrabold tabular-nums",
                  toneTextClass(achievementTone(activeAchievement)),
                )}
              >
                {activeAchievement}%
              </p>
            </div>
          </div>

          <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border p-3">
              <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                <Users className="size-3.5" aria-hidden="true" />
                Team Size
              </dt>
              <dd className="mt-1 text-lg font-bold tabular-nums">
                {formatNumber(asmTeam.length)}
              </dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                <UserCheck className="size-3.5" aria-hidden="true" />
                Active Members
              </dt>
              <dd className="mt-1 text-lg font-bold tabular-nums">
                {formatNumber(asmTeam.filter((u) => u.status === "Active").length)}
              </dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Dec Placements</dt>
              <dd className="mt-1 text-lg font-bold tabular-nums">
                {formatNumber(activeAsm.placed)} / {formatNumber(activeAsm.target)}
              </dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Team Scoops Bal.</dt>
              <dd className="mt-1 text-lg font-bold tabular-nums">{formatNumber(totalScoops)}</dd>
            </div>
          </dl>
        </SectionCard>

        <SectionCard
          title="Demo ASM switcher"
          description="Switch between the 12 ASMs to preview different territories across all ASM pages."
        >
          <div className="space-y-3">
            <div className="space-y-2">
              <Label htmlFor="asm-switcher">Active ASM</Label>
              <Select value={activeAsm.id} onValueChange={handleSwitchAsm}>
                <SelectTrigger id="asm-switcher">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {asmUsers.map((asm) => (
                    <SelectItem key={asm.id} value={asm.id}>
                      {asm.name} · {asm.territory} ({asm.region})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="rounded-lg border bg-[#F5F5F5] p-3 text-xs text-muted-foreground">
              Changing the active ASM updates the header, Dashboard KPIs, Team Members, and Exports
              using the shared `StoreProvider`.
            </p>
          </div>
        </SectionCard>
      </div>

      <SectionCard
        className="mt-6"
        title="Session nudge history (Demo)"
        description="Frontend-only log of member and team nudges recorded during this session. No push notifications are sent."
      >
        {asmNudges.length > 0 ? (
          <ul className="divide-y rounded-lg border">
            {asmNudges.map((nudge) => (
              <li
                key={nudge.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <BellRing className="size-3.5 text-primary" aria-hidden="true" />
                    <span className="font-semibold">{nudge.targetName}</span>
                    <StatusBadge tone="neutral" dot={false}>
                      {nudge.targetType === "team" ? "Team Nudge" : "Member Nudge"}
                    </StatusBadge>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">{nudge.message}</p>
                </div>
                <span className="text-xs text-muted-foreground">{nudge.createdAt}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
            No nudges recorded for {activeAsm.name} in this session yet.
          </p>
        )}
      </SectionCard>
    </>
  );
}
