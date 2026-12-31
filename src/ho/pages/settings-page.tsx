import { Pencil, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { initialSettings, type SeasonConfig, type Settings } from "@/lib/mock-data";
import { formatNumber, formatScoopRate, percent } from "@/lib/format";
import { computePeriodOverview, computeSeasonStatus, seasonHasData } from "@/lib/metrics";
import { useStore } from "@/lib/store";

const title = "Settings";
const description = "Configure Scoop value, TDS and seasons.";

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

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

function formatMonthKey(monthKey: string): string {
  const [y, m] = monthKey.split("-");
  const idx = Number(m) - 1;
  return `${MONTH_NAMES[idx] ?? m} ${y}`;
}

export function SettingsPage() {
  const { settings, setSettings, regions, users, ledger, seasons, setSeasons, resetDemoData } =
    useStore();

  const [draft, setDraft] = useState<Settings>(() => structuredClone(settings));
  const [scoopRateInput, setScoopRateInput] = useState<string>(() =>
    String(settings.scoopsPerRupee),
  );
  const [tdsPercentInput, setTdsPercentInput] = useState<string>(() => String(settings.tdsPercent));
  const [scoopRateConfirmOpen, setScoopRateConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [seasonDialog, setSeasonDialog] = useState<
    { mode: "create" } | { mode: "edit"; seasonId: string } | null
  >(null);
  const [newSeasonName, setNewSeasonName] = useState("");
  const [newSeasonYear, setNewSeasonYear] = useState("2027");
  const [newSeasonMonths, setNewSeasonMonths] = useState<string[]>([]);
  const [seasonDialogError, setSeasonDialogError] = useState<string | null>(null);
  const [deleteSeasonTarget, setDeleteSeasonTarget] = useState<SeasonConfig | null>(null);

  const parsedScoopRate =
    scoopRateInput !== "" && /^\d+$/.test(scoopRateInput) ? Number(scoopRateInput) : null;
  const scoopRateError =
    scoopRateInput === ""
      ? "Enter a whole number greater than zero."
      : parsedScoopRate === null || parsedScoopRate <= 0
        ? "Value of 1 Scoop must be at least 1."
        : null;

  const parsedTdsPercent =
    tdsPercentInput !== "" && /^\d+$/.test(tdsPercentInput) ? Number(tdsPercentInput) : null;
  const tdsPercentError =
    tdsPercentInput === ""
      ? "Enter a whole number between 0 and 100."
      : parsedTdsPercent === null || parsedTdsPercent < 0 || parsedTdsPercent > 100
        ? "TDS percentage must be between 0 and 100."
        : null;

  const appendAudit = (base: Settings, section: string, action: string): Settings => {
    const stamp = nowStamp();
    return {
      ...base,
      lastConfigUpdate: stamp,
      auditLog: [
        {
          id: `CFG-${105 + base.auditLog.length}`,
          action,
          section,
          actor: base.adminName,
          timestamp: stamp,
        },
        ...base.auditLog,
      ].slice(0, 12),
    };
  };

  const saveSection = (section: string, action: string, overrideDraft?: Settings) => {
    const candidate = overrideDraft ?? draft;
    if (candidate.adminName.trim().length < 2 || !candidate.adminEmail.includes("@")) {
      toast.error("Enter a valid administrator name and email address.");
      return;
    }
    const updated = appendAudit(candidate, section, action);
    setDraft(updated);
    setScoopRateInput(String(updated.scoopsPerRupee));
    setSettings(updated);
    toast.success(`${section} saved (demo mode).`);
  };

  const cancelDraftChanges = () => {
    setDraft(structuredClone(settings));
    setScoopRateInput(String(settings.scoopsPerRupee));
    toast.info("Unsaved changes discarded.");
  };

  const handleConfirmReset = () => {
    resetDemoData();
    const fresh = structuredClone(initialSettings);
    setDraft(fresh);
    setScoopRateInput(String(fresh.scoopsPerRupee));
    setResetConfirmOpen(false);
    toast.success("Demo data cleared and restored to initial seed.");
  };

  const editingSeasonId = seasonDialog?.mode === "edit" ? seasonDialog.seasonId : null;
  const usedMonthMap = new Map<string, string>();
  for (const s of seasons) {
    if (s.id === editingSeasonId) continue;
    for (const mk of s.months) {
      usedMonthMap.set(mk, s.name);
    }
  }

  const toggleNewSeasonMonth = (monthKey: string) => {
    if (usedMonthMap.has(monthKey)) return;
    setSeasonDialogError(null);
    setNewSeasonMonths((prev) =>
      prev.includes(monthKey) ? prev.filter((m) => m !== monthKey) : [...prev, monthKey].sort(),
    );
  };

  const openCreateSeasonDialog = () => {
    setSeasonDialogError(null);
    setNewSeasonName("");
    setNewSeasonYear("2027");
    setNewSeasonMonths([]);
    setSeasonDialog({ mode: "create" });
  };

  const openEditSeasonDialog = (season: SeasonConfig) => {
    setSeasonDialogError(null);
    setNewSeasonName(season.name);
    setNewSeasonYear(season.months[0]?.slice(0, 4) ?? "2027");
    setNewSeasonMonths([...season.months]);
    setSeasonDialog({ mode: "edit", seasonId: season.id });
  };

  const handleSaveSeason = () => {
    if (!seasonDialog) return;
    const trimmed = newSeasonName.trim();
    if (trimmed.length < 3) {
      setSeasonDialogError("Enter a season name (at least 3 characters).");
      return;
    }
    const editingId = seasonDialog.mode === "edit" ? seasonDialog.seasonId : null;
    if (seasons.some((s) => s.id !== editingId && s.name.toLowerCase() === trimmed.toLowerCase())) {
      setSeasonDialogError("A season with this name already exists.");
      return;
    }
    if (newSeasonMonths.length === 0) {
      setSeasonDialogError("Select at least one calendar month for the season.");
      return;
    }
    const conflictingMonth = newSeasonMonths.find((mk) => usedMonthMap.has(mk));
    if (conflictingMonth) {
      setSeasonDialogError(
        `${formatMonthKey(conflictingMonth)} is already used in ${usedMonthMap.get(conflictingMonth)}.`,
      );
      return;
    }

    const sortedMonths = [...newSeasonMonths].sort();
    const computedStatus = computeSeasonStatus(sortedMonths, new Date("2027-04-14T12:00:00"));
    if (seasonDialog.mode === "edit") {
      setSeasons((prev) =>
        prev.map((s) =>
          s.id === seasonDialog.seasonId
            ? { ...s, name: trimmed, months: sortedMonths, status: computedStatus }
            : s,
        ),
      );
      const updated = appendAudit(
        settings,
        "Season Setup",
        `Updated season "${trimmed}" (${sortedMonths.map(formatMonthKey).join(", ")})`,
      );
      setSettings(updated);
      setDraft(updated);
      toast.success(`Season "${trimmed}" updated.`);
    } else {
      const created: SeasonConfig = {
        id: `SEA-${String(seasons.length + 1).padStart(2, "0")}`,
        name: trimmed,
        months: sortedMonths,
        status: computedStatus,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setSeasons((prev) => [...prev, created]);
      const updated = appendAudit(
        settings,
        "Season Setup",
        `Created season "${created.name}" (${created.months.map(formatMonthKey).join(", ")})`,
      );
      setSettings(updated);
      setDraft(updated);
      toast.success(`Season "${created.name}" created.`);
    }

    setSeasonDialog(null);
    setNewSeasonName("");
    setNewSeasonMonths([]);
  };

  const handleConfirmDeleteSeason = () => {
    if (!deleteSeasonTarget) return;
    if (seasonHasData(deleteSeasonTarget, users)) {
      toast.error("This season has data and can't be deleted.");
      setDeleteSeasonTarget(null);
      return;
    }
    setSeasons((prev) => prev.filter((s) => s.id !== deleteSeasonTarget.id));
    const updated = appendAudit(
      settings,
      "Season Setup",
      `Deleted season "${deleteSeasonTarget.name}"`,
    );
    setSettings(updated);
    setDraft(updated);
    toast.success(`Deleted ${deleteSeasonTarget.name}.`);
    setDeleteSeasonTarget(null);
  };

  return (
    <>
      <PageHeader title={title} description={description}>
        <Button
          variant="outline"
          onClick={() => setResetConfirmOpen(true)}
          className="w-full sm:w-auto"
        >
          <RotateCcw aria-hidden="true" />
          Reset demo data
        </Button>
      </PageHeader>

      <div className="space-y-6">
        <SectionCard
          title="Programme rates"
          description="Conversion rate and TDS applied across Scoop Club."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="set-conversion">Value of 1 Scoop (₹)</Label>
              <Input
                id="set-conversion"
                type="text"
                inputMode="numeric"
                value={scoopRateInput}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (!/^\d*$/.test(raw)) return;
                  setScoopRateInput(raw.replace(/^0+(?=\d)/, ""));
                }}
                placeholder="1"
                aria-invalid={Boolean(scoopRateError)}
              />
              <p className="text-xs text-muted-foreground">
                Applies to all users · Current:{" "}
                <span className="font-semibold text-foreground">
                  {formatScoopRate(settings.scoopsPerRupee)}
                </span>
              </p>
              {scoopRateError ? (
                <p className="text-xs font-medium text-primary" role="alert">
                  {scoopRateError}
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="set-tds">TDS (%)</Label>
                <StatusBadge tone="warning" dot={false}>
                  Pending legal confirmation
                </StatusBadge>
              </div>
              <Input
                id="set-tds"
                type="text"
                inputMode="numeric"
                value={tdsPercentInput}
                onChange={(e) => {
                  const raw = e.target.value;
                  if (!/^\d*$/.test(raw)) return;
                  setTdsPercentInput(raw.replace(/^0+(?=\d)/, ""));
                }}
                placeholder="10"
                aria-invalid={Boolean(tdsPercentError)}
              />
              <p className="text-xs text-muted-foreground">
                Applied to all voucher &amp; physical gift redemptions (default 10%).
              </p>
              {tdsPercentError ? (
                <p className="text-xs font-medium text-primary" role="alert">
                  {tdsPercentError}
                </p>
              ) : null}
            </div>
          </div>
          <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setTdsPercentInput(String(settings.tdsPercent));
                cancelDraftChanges();
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (scoopRateError || parsedScoopRate === null) {
                  toast.error(scoopRateError ?? "Enter a valid Scoop conversion rate.");
                  return;
                }
                if (tdsPercentError || parsedTdsPercent === null) {
                  toast.error(tdsPercentError ?? "Enter a valid TDS percentage.");
                  return;
                }
                const nextDraft = { ...draft, tdsPercent: parsedTdsPercent };
                setDraft(nextDraft);
                if (parsedScoopRate !== settings.scoopsPerRupee) {
                  setScoopRateConfirmOpen(true);
                  return;
                }
                const tdsChanged = parsedTdsPercent !== settings.tdsPercent;
                saveSection(
                  "Programme Rates",
                  tdsChanged
                    ? `Updated TDS percentage from ${settings.tdsPercent}% to ${parsedTdsPercent}%`
                    : "Updated programme rates",
                  nextDraft,
                );
              }}
            >
              <Save aria-hidden="true" />
              Save Rates
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          title="Season setup"
          description="Seasons aggregate targets and placements across selected calendar months."
          action={
            <Button type="button" size="sm" onClick={openCreateSeasonDialog}>
              <Plus aria-hidden="true" />
              Create Season
            </Button>
          }
        >
          <div className="space-y-3">
            {seasons.map((season) => {
              const { stat } = computePeriodOverview({
                regions,
                users,
                ledger,
                seasons,
                periodValue: `season:${season.id}`,
              });
              const pct = percent(stat.placements, stat.target);
              const hasData = seasonHasData(season, users);
              const statusTone =
                season.status === "Active"
                  ? "success"
                  : season.status === "Upcoming"
                    ? "info"
                    : "neutral";
              return (
                <div key={season.id} className="rounded-xl border p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-bold">{season.name}</p>
                        <StatusBadge tone={statusTone}>{season.status}</StatusBadge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Included months ({season.months.length}):{" "}
                        <span className="font-medium text-foreground">
                          {season.months.map(formatMonthKey).join(", ")}
                        </span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="mr-1 text-right text-xs">
                        <p className="text-muted-foreground">Placed / Target</p>
                        <p className="mt-0.5 text-sm font-bold tabular-nums">
                          {formatNumber(stat.placements)} / {formatNumber(stat.target)} ({pct}%)
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditSeasonDialog(season)}
                      >
                        <Pencil aria-hidden="true" />
                        Edit
                      </Button>
                      {hasData ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span
                              className="inline-flex"
                              tabIndex={0}
                              title="This season has data and can't be deleted."
                            >
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled
                                aria-label={`Delete ${season.name}`}
                              >
                                <Trash2 aria-hidden="true" />
                                Delete
                              </Button>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent>
                            This season has data and can&apos;t be deleted.
                          </TooltipContent>
                        </Tooltip>
                      ) : (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDeleteSeasonTarget(season)}
                          aria-label={`Delete ${season.name}`}
                        >
                          <Trash2 aria-hidden="true" />
                          Delete
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      </div>

      {/* Scoop Value Confirmation Dialog */}
      <AlertDialog open={scoopRateConfirmOpen} onOpenChange={setScoopRateConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Update Scoop value?</AlertDialogTitle>
            <AlertDialogDescription>
              Change the Scoop value from{" "}
              <strong>{formatScoopRate(settings.scoopsPerRupee)}</strong> to{" "}
              <strong>{formatScoopRate(parsedScoopRate ?? 1)}</strong>? This immediately updates
              displayed rupee equivalents across both HO and ASM dashboards.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setScoopRateConfirmOpen(false);
                if (parsedScoopRate !== null && parsedScoopRate > 0) {
                  saveSection(
                    "Scoop Value",
                    `Updated Scoop value from ${formatScoopRate(settings.scoopsPerRupee)} to ${formatScoopRate(parsedScoopRate)}`,
                    { ...draft, scoopsPerRupee: parsedScoopRate },
                  );
                }
              }}
            >
              Confirm Update
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create / Edit Season Dialog */}
      <Dialog
        open={Boolean(seasonDialog)}
        onOpenChange={(open) => (open ? undefined : setSeasonDialog(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {seasonDialog?.mode === "edit" ? "Edit Season" : "Create Season"}
            </DialogTitle>
            <DialogDescription>
              Select the calendar months that contribute to this season&apos;s calculated target and
              placement totals.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-1">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="new-season-name">Season Name</Label>
                <Input
                  id="new-season-name"
                  value={newSeasonName}
                  onChange={(e) => {
                    setNewSeasonName(e.target.value);
                    setSeasonDialogError(null);
                  }}
                  placeholder="e.g. Season 2: May to August 2027"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="new-season-year">Calendar Year</Label>
                <Select value={newSeasonYear} onValueChange={setNewSeasonYear}>
                  <SelectTrigger id="new-season-year">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="2026">2026</SelectItem>
                    <SelectItem value="2027">2027</SelectItem>
                    <SelectItem value="2028">2028</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Select Included Months ({newSeasonMonths.length} selected)</Label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MONTH_NAMES.map((mName, idx) => {
                  const key = `${newSeasonYear}-${String(idx + 1).padStart(2, "0")}`;
                  const checked = newSeasonMonths.includes(key);
                  const usedInSeason = usedMonthMap.get(key);
                  return (
                    <label
                      key={key}
                      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
                        usedInSeason
                          ? "cursor-not-allowed bg-muted/40 text-muted-foreground opacity-70"
                          : "cursor-pointer hover:bg-accent"
                      }`}
                    >
                      <Checkbox
                        checked={checked}
                        disabled={Boolean(usedInSeason)}
                        onCheckedChange={() => toggleNewSeasonMonth(key)}
                        className="mt-0.5"
                      />
                      <span className="leading-tight">
                        <span className="block">
                          {mName} {newSeasonYear}
                        </span>
                        {usedInSeason ? (
                          <span className="mt-0.5 block text-[10px] font-normal text-muted-foreground">
                            Used in {usedInSeason}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
            {seasonDialogError ? (
              <p
                className="rounded-lg bg-primary-soft p-3 text-xs font-medium text-primary"
                role="alert"
              >
                {seasonDialogError}
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setSeasonDialog(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSaveSeason}>
              {seasonDialog?.mode === "edit" ? "Save Season" : "Create Season"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Season Confirmation Dialog */}
      <AlertDialog
        open={Boolean(deleteSeasonTarget)}
        onOpenChange={(open) => (open ? undefined : setDeleteSeasonTarget(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteSeasonTarget?.name ?? "season"}?</AlertDialogTitle>
            <AlertDialogDescription>
              Delete {deleteSeasonTarget?.name ?? "this season"}? This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmDeleteSeason}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Demo Settings Confirmation Dialog */}
      <AlertDialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>
              This will clear saved browser changes (uploads, users, targets, achievements, ledger,
              and settings) and restore the original demo seed data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmReset}>Reset demo data</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
