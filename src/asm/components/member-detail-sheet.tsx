import { Coins } from "lucide-react";

import { achievementTone, StatusBadge, toneTextClass } from "@/shared/components/status-badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDisplayDate, formatNumber, percent, scoopsToRupees } from "@/lib/format";
import { formatMonthKeyLabel, getUserRollup } from "@/lib/metrics";
import { type TeamUser, type TrackedMonthKey } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface MemberDetailSheetProps {
  member: TeamUser | null;
  onClose: () => void;
}

export function MemberDetailSheet({ member, onClose }: MemberDetailSheetProps) {
  const { users, ledger, seasons, settings } = useStore();

  if (!member) {
    return <Dialog open={false} onOpenChange={() => onClose()} />;
  }

  const memberLedger = ledger.filter((tx) => tx.userId === member.id);
  const activeSeason = seasons.find((s) => s.status === "Active") ?? seasons[0];
  const latestMonth = activeSeason?.months[activeSeason.months.length - 1] ?? "2027-04";
  const latestMonthLabel = formatMonthKeyLabel(latestMonth);
  const latestRollup = getUserRollup(member, users, latestMonth as TrackedMonthKey);
  const latestPct = percent(latestRollup.placements, latestRollup.target);

  let seasonPlaced = 0;
  let seasonTarget = 0;
  for (const mk of activeSeason?.months ?? []) {
    const r = getUserRollup(member, users, mk as TrackedMonthKey);
    seasonPlaced += r.placements;
    seasonTarget += r.target;
  }
  const seasonPct = percent(seasonPlaced, seasonTarget);

  return (
    <Dialog open={Boolean(member)} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 pr-6">
            <DialogTitle>{member.name}</DialogTitle>
            <StatusBadge tone={member.status === "Active" ? "success" : "warning"}>
              {member.status}
            </StatusBadge>
          </div>
          <DialogDescription>
            {member.empCode} · {member.role} · {member.territory} ({member.region})
          </DialogDescription>
        </DialogHeader>

        <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className="rounded-lg border p-3">
            <dt className="text-xs text-muted-foreground">{latestMonthLabel} placed / target</dt>
            <dd className="mt-1 text-base font-bold tabular-nums">
              {formatNumber(latestRollup.placements)} / {formatNumber(latestRollup.target)}
            </dd>
            <dd className={cn("text-xs font-semibold", toneTextClass(achievementTone(latestPct)))}>
              {latestPct}%
            </dd>
          </div>
          <div className="rounded-lg border p-3">
            <dt className="text-xs text-muted-foreground">
              {activeSeason?.name ?? settings.seasonName}
            </dt>
            <dd className="mt-1 text-base font-bold tabular-nums">
              {formatNumber(seasonPlaced)} / {formatNumber(seasonTarget)}
            </dd>
            <dd className="text-xs text-muted-foreground">{seasonPct}% achieved</dd>
          </div>
          <div className="col-span-2 rounded-lg border p-3 sm:col-span-1">
            <dt className="text-xs text-muted-foreground">Scoops Balance</dt>
            <dd className="mt-1 text-base font-bold tabular-nums">{formatNumber(member.scoops)}</dd>
            <dd className="text-xs text-success">
              ₹{formatNumber(scoopsToRupees(member.scoops, settings.scoopsPerRupee))}
            </dd>
          </div>
        </dl>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2.5 text-xs">
          <span>
            <span className="font-semibold">{member.stonesUnlocked ?? 0}/3</span> Scoop Stones
            unlocked
          </span>
        </div>

        <div className="mt-5">
          <h3 className="mb-3 text-sm font-semibold">Scoop History ({memberLedger.length})</h3>
          {memberLedger.length > 0 ? (
            <ul className="divide-y rounded-lg border">
              {memberLedger.map((tx) => (
                <li
                  key={tx.id}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Coins className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="truncate font-medium">{tx.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {tx.type} · {formatDisplayDate(tx.date)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 font-bold tabular-nums",
                      tx.scoops >= 0 ? "text-success" : "text-primary",
                    )}
                  >
                    {tx.scoops >= 0 ? `+${formatNumber(tx.scoops)}` : formatNumber(tx.scoops)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-lg border p-4 text-center text-xs text-muted-foreground">
              No recent Scoop ledger transactions for {member.name}.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
