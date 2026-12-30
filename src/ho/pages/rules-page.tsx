import {
  Award,
  CheckCircle2,
  Clock,
  Gem,
  Pencil,
  Plus,
  Scale,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { StatusBadge } from "@/shared/components/status-badge";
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatNumber, formatScoopRate, scoopsToRupees } from "@/lib/format";
import {
  STONE_LEVELS,
  type AchievementRatio,
  type RatioLevel,
  type StoneLevel,
  type StoneMilestone,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";

const title = "Scoop Rules";
const description =
  "Configure Achievement to Scoops Ratios and placement-based Scoop Stone milestones.";

function tomorrowDates(): { iso: string; display: string } {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return {
    iso: tomorrow.toISOString().slice(0, 10),
    display: tomorrow.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  };
}

function nowStamp(): string {
  const now = new Date();
  const datePart = now.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timePart = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

interface MilestoneDraft {
  mode: "add" | "edit";
  id: string | null;
  level: StoneLevel;
  stoneName: string;
  placementThreshold: string;
  scoopsReward: string;
  pendingReward: boolean;
}

export function RulesPage() {
  const {
    achievementRatios,
    setAchievementRatios,
    stoneMilestones,
    setStoneMilestones,
    fullSetBonuses,
    settings,
    setSettings,
  } = useStore();

  const [editingRatio, setEditingRatio] = useState<AchievementRatio | null>(null);
  const [ratioInput, setRatioInput] = useState("");
  const [ratioError, setRatioError] = useState<string | null>(null);

  const [activeStoneLevel, setActiveStoneLevel] = useState<StoneLevel>("RSSM");
  const [milestoneDraft, setMilestoneDraft] = useState<MilestoneDraft | null>(null);
  const [milestoneError, setMilestoneError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<StoneMilestone | null>(null);

  const openEditRatio = (ratio: AchievementRatio) => {
    setEditingRatio(ratio);
    setRatioInput(String(ratio.pendingPlacementsPerScoop ?? ratio.placementsPerScoop));
    setRatioError(null);
  };

  const handleSaveRatio = () => {
    if (!editingRatio) return;
    const parsed = Number(ratioInput);
    if (!Number.isInteger(parsed) || parsed < 1) {
      setRatioError("Enter a whole number >= 1 (placements per 1 Scoop).");
      return;
    }

    const { iso: appliesFromIso, display: appliesFromDisplay } = tomorrowDates();
    const prevLabel = `${editingRatio.placementsPerScoop}:1`;
    const nextLabel = `${parsed}:1`;
    const stamp = nowStamp();

    setAchievementRatios((prev) =>
      prev.map((item) =>
        item.level === editingRatio.level
          ? {
              ...item,
              pendingPlacementsPerScoop: parsed === item.placementsPerScoop ? null : parsed,
              appliesFrom: parsed === item.placementsPerScoop ? null : appliesFromIso,
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : item,
      ),
    );

    if (parsed !== editingRatio.placementsPerScoop) {
      setSettings((prev) => ({
        ...prev,
        lastConfigUpdate: stamp,
        auditLog: [
          {
            id: `CFG-${105 + prev.auditLog.length}`,
            action: `Scheduled ${editingRatio.level} ratio change from ${prevLabel} to ${nextLabel} (Applies from: ${appliesFromDisplay})`,
            section: "Scoop Rules",
            actor: prev.adminName,
            timestamp: stamp,
          },
          ...prev.auditLog,
        ].slice(0, 12),
      }));
      toast.success(
        `${editingRatio.level} ratio updated to ${nextLabel}. Applies from: ${appliesFromDisplay}`,
      );
    } else {
      toast.info(`${editingRatio.level} ratio remains ${prevLabel}.`);
    }

    setEditingRatio(null);
  };

  const openAddMilestone = (level: StoneLevel) => {
    setMilestoneError(null);
    setMilestoneDraft({
      mode: "add",
      id: null,
      level,
      stoneName: "",
      placementThreshold: "",
      scoopsReward: "",
      pendingReward: false,
    });
  };

  const openEditMilestone = (milestone: StoneMilestone) => {
    setMilestoneError(null);
    setMilestoneDraft({
      mode: "edit",
      id: milestone.id,
      level: milestone.level,
      stoneName: milestone.stoneName,
      placementThreshold: String(milestone.placementThreshold),
      scoopsReward: milestone.scoopsReward === null ? "" : String(milestone.scoopsReward),
      pendingReward: milestone.scoopsReward === null,
    });
  };

  const handleSaveMilestone = () => {
    if (!milestoneDraft) return;
    const stoneName = milestoneDraft.stoneName.trim();
    const threshold = Number(milestoneDraft.placementThreshold);
    const reward = milestoneDraft.pendingReward ? null : Number(milestoneDraft.scoopsReward);

    if (stoneName.length < 2) {
      setMilestoneError("Enter a stone name (at least 2 characters).");
      return;
    }
    if (!Number.isInteger(threshold) || threshold <= 0) {
      setMilestoneError("Placement threshold must be a whole number greater than zero.");
      return;
    }
    if (reward !== null && (!Number.isInteger(reward) || reward <= 0)) {
      setMilestoneError(
        "Scoop reward must be a whole number greater than zero, or mark Pending Confirmation.",
      );
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (milestoneDraft.mode === "add") {
      const created: StoneMilestone = {
        id: `STM-${Date.now().toString().slice(-4)}`,
        level: milestoneDraft.level,
        stoneName,
        placementThreshold: threshold,
        scoopsReward: reward,
        updatedAt: today,
      };
      setStoneMilestones((prev) => [...prev, created]);
      toast.success(`Added ${stoneName} milestone for ${milestoneDraft.level}.`);
    } else if (milestoneDraft.id) {
      setStoneMilestones((prev) =>
        prev.map((m) =>
          m.id === milestoneDraft.id
            ? {
                ...m,
                stoneName,
                placementThreshold: threshold,
                scoopsReward: reward,
                updatedAt: today,
              }
            : m,
        ),
      );
      toast.success(`Updated ${stoneName} milestone for ${milestoneDraft.level}.`);
    }

    setMilestoneDraft(null);
  };

  const handleDeleteMilestone = () => {
    if (!deleteTarget) return;
    setStoneMilestones((prev) => prev.filter((m) => m.id !== deleteTarget.id));
    toast.success(`Removed ${deleteTarget.stoneName} milestone from ${deleteTarget.level}.`);
    setDeleteTarget(null);
  };

  const ratioPreviewLevel: RatioLevel | null = editingRatio?.level ?? null;

  return (
    <>
      <PageHeader title={title} description={description}>
        <StatusBadge
          tone="neutral"
          dot={false}
          className="border border-dashed bg-card px-3 py-1.5"
        >
          Conversion: {formatScoopRate(settings.scoopsPerRupee)}
        </StatusBadge>
      </PageHeader>

      <div className="mb-4 flex items-start gap-2.5 rounded-xl border bg-card px-4 py-3 text-xs text-muted-foreground shadow-card">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <span className="font-semibold text-foreground">Points Setup (Demo configuration):</span>{" "}
          Ratio edits take effect from the next calendar day. Editing rules here does not
          retroactively recalculate historical Scoop balances or ledger entries.
        </p>
      </div>

      {/* A. Achievement to Scoops Ratio */}
      <SectionCard
        title="Achievement to Scoops Ratio"
        description="One ratio per employee level (placements required per 1 Scoop earned). Changes apply from tomorrow."
      >
        <div className="grid gap-4 md:grid-cols-3">
          {achievementRatios.map((ratio) => (
            <div key={ratio.level} className="flex flex-col justify-between rounded-xl border p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                    <Scale className="size-4 text-primary" aria-hidden="true" />
                    {ratio.level}
                  </span>
                  <StatusBadge tone="success" dot={false}>
                    Active
                  </StatusBadge>
                </div>
                <p className="mt-3 text-2xl font-extrabold tabular-nums">
                  {ratio.placementsPerScoop}:1
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {ratio.placementsPerScoop}{" "}
                  {ratio.placementsPerScoop === 1 ? "placement" : "placements"} = 1 Scoop (₹
                  {formatNumber(scoopsToRupees(1, settings.scoopsPerRupee))})
                </p>
                {ratio.pendingPlacementsPerScoop !== null && ratio.appliesFrom ? (
                  <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-warning-soft px-2.5 py-1.5 text-xs font-medium text-warning">
                    <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      Scheduled {ratio.pendingPlacementsPerScoop}:1 · Applies from:{" "}
                      {formatDisplayDate(ratio.appliesFrom)}
                    </span>
                  </div>
                ) : null}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="mt-4 w-full"
                onClick={() => openEditRatio(ratio)}
              >
                <Pencil aria-hidden="true" />
                Edit Ratio
              </Button>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* B. Scoop Stones — Placement Milestones */}
      <SectionCard
        className="mt-6"
        title="Scoop Stones — Placement milestones"
        description="Placement-based Scoop Stone milestones configured separately for each employee level."
      >
        <Tabs value={activeStoneLevel} onValueChange={(v) => setActiveStoneLevel(v as StoneLevel)}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <TabsList>
              {STONE_LEVELS.map((lvl) => (
                <TabsTrigger key={lvl} value={lvl}>
                  {lvl}
                </TabsTrigger>
              ))}
            </TabsList>
            <Button size="sm" onClick={() => openAddMilestone(activeStoneLevel)}>
              <Plus aria-hidden="true" />
              Add {activeStoneLevel} Milestone
            </Button>
          </div>

          {STONE_LEVELS.map((lvl) => {
            const levelMilestones = stoneMilestones
              .filter((m) => m.level === lvl)
              .sort((a, b) => a.placementThreshold - b.placementThreshold);

            return (
              <TabsContent key={lvl} value={lvl} className="mt-4">
                {levelMilestones.length > 0 ? (
                  <div className="grid gap-3 md:grid-cols-3">
                    {levelMilestones.map((m, idx) => (
                      <div
                        key={m.id}
                        className="flex flex-col justify-between rounded-xl border p-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                              <Gem className="size-4 text-primary" aria-hidden="true" />
                              Stone {idx + 1}: {m.stoneName}
                            </span>
                            {m.scoopsReward === null ? (
                              <StatusBadge tone="warning" dot={false}>
                                Pending Confirmation
                              </StatusBadge>
                            ) : (
                              <StatusBadge tone="success" dot={false}>
                                Active
                              </StatusBadge>
                            )}
                          </div>
                          <dl className="mt-3 space-y-1.5 text-xs">
                            <div className="flex justify-between">
                              <dt className="text-muted-foreground">Placement Threshold</dt>
                              <dd className="font-semibold tabular-nums">
                                {formatNumber(m.placementThreshold)} placements
                              </dd>
                            </div>
                            <div className="flex justify-between">
                              <dt className="text-muted-foreground">Scoop Reward</dt>
                              <dd className="font-semibold tabular-nums">
                                {m.scoopsReward === null
                                  ? "Pending Confirmation"
                                  : `${formatNumber(m.scoopsReward)} Scoops (₹${formatNumber(scoopsToRupees(m.scoopsReward, settings.scoopsPerRupee))})`}
                              </dd>
                            </div>
                          </dl>
                        </div>
                        <div className="mt-4 flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="flex-1"
                            onClick={() => openEditMilestone(m)}
                          >
                            <Pencil aria-hidden="true" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={`Remove ${m.stoneName}`}
                            onClick={() => setDeleteTarget(m)}
                          >
                            <Trash2 aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                    No placement milestones configured for {lvl}.
                  </p>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      </SectionCard>

      {/* C. Full-Set Bonuses (Pending Confirmation) */}
      <SectionCard
        className="mt-6"
        title="Full-Set Stone Bonuses"
        description="Season full-set completion bonuses remain Pending Confirmation and are not active in earning calculations."
      >
        <div className="grid gap-3 md:grid-cols-3">
          {fullSetBonuses.map((bonus) => (
            <div key={bonus.id} className="rounded-xl border border-dashed bg-muted/20 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold">
                  <Award className="size-4 text-warning" aria-hidden="true" />
                  {bonus.levelLabel} Full-Set
                </span>
                <StatusBadge tone="warning">{bonus.status}</StatusBadge>
              </div>
              <p className="mt-2 text-lg font-extrabold tabular-nums">
                {formatNumber(bonus.scoops)} Scoops{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (₹{formatNumber(scoopsToRupees(bonus.scoops, settings.scoopsPerRupee))})
                </span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{bonus.condition}</p>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Edit Ratio Dialog */}
      <Dialog
        open={Boolean(editingRatio)}
        onOpenChange={(open) => (open ? undefined : setEditingRatio(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Ratio · {ratioPreviewLevel}</DialogTitle>
            <DialogDescription>
              Specify how many verified placements earn 1 Scoop. Changes take effect from the next
              calendar day.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="space-y-2">
              <Label htmlFor="ratio-input">Placements per 1 Scoop</Label>
              <Input
                id="ratio-input"
                type="number"
                min={1}
                step={1}
                value={ratioInput}
                onChange={(e) => {
                  setRatioInput(e.target.value);
                  setRatioError(null);
                }}
              />
              <p className="text-xs text-muted-foreground">
                Preview: <strong className="text-foreground">{ratioInput || "?"}:1</strong> ·
                Applies from: <strong className="text-foreground">{tomorrowDates().display}</strong>
              </p>
            </div>
            {ratioError ? (
              <p
                className="rounded-lg bg-primary-soft p-3 text-xs font-medium text-primary"
                role="alert"
              >
                {ratioError}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditingRatio(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveRatio}>
              <CheckCircle2 aria-hidden="true" />
              Save Ratio
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Milestone Dialog */}
      <Dialog
        open={Boolean(milestoneDraft)}
        onOpenChange={(open) => (open ? undefined : setMilestoneDraft(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {milestoneDraft?.mode === "edit" ? "Edit Stone Milestone" : "Add Stone Milestone"} ·{" "}
              {milestoneDraft?.level}
            </DialogTitle>
            <DialogDescription>
              Configure placement threshold and Scoop reward for this level.
            </DialogDescription>
          </DialogHeader>
          {milestoneDraft ? (
            <div className="space-y-4 py-1">
              <div className="space-y-2">
                <Label htmlFor="stone-name">Stone Name</Label>
                <Input
                  id="stone-name"
                  value={milestoneDraft.stoneName}
                  onChange={(e) => {
                    setMilestoneDraft({ ...milestoneDraft, stoneName: e.target.value });
                    setMilestoneError(null);
                  }}
                  placeholder="e.g. Topaz"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stone-threshold">Placement Threshold</Label>
                <Input
                  id="stone-threshold"
                  type="number"
                  min={1}
                  step={1}
                  value={milestoneDraft.placementThreshold}
                  onChange={(e) => {
                    setMilestoneDraft({ ...milestoneDraft, placementThreshold: e.target.value });
                    setMilestoneError(null);
                  }}
                  placeholder="e.g. 50"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="stone-reward">Scoop Reward</Label>
                <Input
                  id="stone-reward"
                  type="number"
                  min={1}
                  step={1}
                  disabled={milestoneDraft.pendingReward}
                  value={milestoneDraft.pendingReward ? "" : milestoneDraft.scoopsReward}
                  onChange={(e) => {
                    setMilestoneDraft({ ...milestoneDraft, scoopsReward: e.target.value });
                    setMilestoneError(null);
                  }}
                  placeholder={milestoneDraft.pendingReward ? "Pending Confirmation" : "e.g. 500"}
                />
                <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-muted-foreground">
                  <Checkbox
                    checked={milestoneDraft.pendingReward}
                    onCheckedChange={(checked) =>
                      setMilestoneDraft({ ...milestoneDraft, pendingReward: Boolean(checked) })
                    }
                  />
                  <span>Mark reward amount as Pending Confirmation</span>
                </label>
              </div>
              {milestoneError ? (
                <p
                  className="rounded-lg bg-primary-soft p-3 text-xs font-medium text-primary"
                  role="alert"
                >
                  {milestoneError}
                </p>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setMilestoneDraft(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveMilestone}>
              {milestoneDraft?.mode === "edit" ? "Save Milestone" : "Add Milestone"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Milestone Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => (open ? undefined : setDeleteTarget(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove milestone?</AlertDialogTitle>
            <AlertDialogDescription>
              Remove <strong>{deleteTarget?.stoneName}</strong> ({deleteTarget?.placementThreshold}{" "}
              placements) from {deleteTarget?.level}? Existing historical Scoop balances will not be
              modified.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteMilestone}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
