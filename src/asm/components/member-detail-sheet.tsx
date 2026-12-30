import { BellRing, Coins, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatNumber, percent, scoopsToRupees } from "@/lib/format";
import { type TeamUser } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

interface MemberDetailSheetProps {
  member: TeamUser | null;
  onClose: () => void;
}

export function MemberDetailSheet({ member, onClose }: MemberDetailSheetProps) {
  const { users, ledger, activeAsmId, nudges, setNudges, settings } = useStore();
  const [nudgeOpen, setNudgeOpen] = useState(false);
  const [nudgeNote, setNudgeNote] = useState(
    "Please follow up on your pending placements and targets.",
  );

  const asmUsers = users.filter((u) => u.role === "ASM");
  const activeAsm = asmUsers.find((a) => a.id === activeAsmId) ?? asmUsers[0]!;

  if (!member) {
    return <Dialog open={false} onOpenChange={() => onClose()} />;
  }

  const memberLedger = ledger.filter((tx) => tx.userId === member.id);

  const decPct = percent(member.placed, member.target);
  const seasonPlaced = member.seasonPlaced ?? Math.round(member.placed * 2.4);
  const seasonTarget = member.seasonTarget ?? member.target * 3;
  const seasonPct = percent(seasonPlaced, seasonTarget);

  const handleConfirmNudge = () => {
    const now = new Date();
    const stamp = `${now.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, ${now.toTimeString().slice(0, 5)}`;
    setNudges((prev) => [
      {
        id: `NDG-${102 + nudges.length}`,
        asmId: activeAsm.id,
        asmName: activeAsm.name,
        targetType: "member",
        userId: member.id,
        targetName: member.name,
        message: nudgeNote.trim() || "Follow up on pending placements and targets.",
        createdAt: stamp,
      },
      ...prev,
    ]);
    setNudgeOpen(false);
    toast.success(`Nudge sent to ${member.name} (demo simulation — no push notification sent).`);
  };

  return (
    <>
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
              <dt className="text-xs text-muted-foreground">December Target</dt>
              <dd className="mt-1 text-base font-bold tabular-nums">
                {formatNumber(member.placed)} / {formatNumber(member.target)}
              </dd>
              <dd className={cn("text-xs font-semibold", toneTextClass(achievementTone(decPct)))}>
                {decPct}%
              </dd>
            </div>
            <div className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">Season Target</dt>
              <dd className="mt-1 text-base font-bold tabular-nums">
                {formatNumber(seasonPlaced)} / {formatNumber(seasonTarget)}
              </dd>
              <dd className="text-xs text-muted-foreground">{seasonPct}% achieved</dd>
            </div>
            <div className="col-span-2 rounded-lg border p-3 sm:col-span-1">
              <dt className="text-xs text-muted-foreground">Scoops Balance</dt>
              <dd className="mt-1 text-base font-bold tabular-nums">
                {formatNumber(member.scoops)}
              </dd>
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
            <Button size="sm" onClick={() => setNudgeOpen(true)}>
              <Send aria-hidden="true" />
              Nudge Member
            </Button>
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
                          {tx.type} · {tx.date}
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

      <AlertDialog open={nudgeOpen} onOpenChange={setNudgeOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <BellRing className="size-4 text-primary" aria-hidden="true" />
              Send Nudge to {member.name}?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Demo simulation only — records a reminder in session state without sending a real push
              notification.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="space-y-2 py-1">
            <Label htmlFor="member-nudge-note">Reminder message</Label>
            <Input
              id="member-nudge-note"
              value={nudgeNote}
              onChange={(e) => setNudgeNote(e.target.value)}
              maxLength={140}
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmNudge}>Send Nudge</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
