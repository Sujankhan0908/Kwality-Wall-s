import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Disc3,
  Eye,
  Gamepad2,
  Gift,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { StatusBadge, type Tone } from "@/shared/components/status-badge";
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatDisplayDate, formatNumber } from "@/lib/format";
import {
  defaultGameOutcomes,
  expectedScoopsPer100,
  GAME_TYPES,
  type GameOutcome,
  type GameSchedule,
  type GameStatus,
  type GameType,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const title = "Engagement Games";
const description =
  "Schedule game days, configure fixed Scoop outcomes and winning ratios, and review game reports.";

const statusTone: Record<GameStatus, Tone> = {
  Completed: "success",
  Scheduled: "info",
  Draft: "neutral",
};

const GAME_CARDS: ReadonlyArray<{
  type: GameType;
  description: string;
  icon: typeof Disc3;
}> = [
  {
    type: "Spin the Wheel",
    description: "Users spin to win a Scoop outcome.",
    icon: Disc3,
  },
  {
    type: "Scratch Card",
    description: "Users scratch to reveal a Scoop reward.",
    icon: Sparkles,
  },
  {
    type: "Mystery Box",
    description: "Users open a box for a fixed Scoop prize.",
    icon: Gift,
  },
];

const WEEKDAYS = [
  { idx: 1, label: "Mon" },
  { idx: 2, label: "Tue" },
  { idx: 3, label: "Wed" },
  { idx: 4, label: "Thu" },
  { idx: 5, label: "Fri" },
  { idx: 6, label: "Sat" },
  { idx: 0, label: "Sun" },
] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split("-");
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthTitle(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const idx = Number(mStr) - 1;
  return `${MONTH_NAMES[idx] ?? mStr} ${yStr}`;
}

function buildCalendarCells(monthKey: string): Array<string | null> {
  const [yStr, mStr] = monthKey.split("-");
  const year = Number(yStr);
  const monthIdx = Number(mStr) - 1;
  const firstDay = new Date(year, monthIdx, 1);
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  const mondayOffset = (firstDay.getDay() + 6) % 7;

  const cells: Array<string | null> = [];
  for (let i = 0; i < mondayOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${monthKey}-${String(d).padStart(2, "0")}`);
  }
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

function expandMonthRangeWeekdays(
  fromMonth: string,
  toMonth: string,
  weekdays: number[],
  todayIso: string,
  blockedDates: Set<string>,
): string[] {
  if (!fromMonth || !toMonth || toMonth < fromMonth || weekdays.length === 0) return [];
  const [sy, sm] = fromMonth.split("-").map(Number);
  const [ey, em] = toMonth.split("-").map(Number);
  if (!sy || !sm || !ey || !em) return [];
  const cur = new Date(sy, sm - 1, 1);
  const end = new Date(ey, em, 0);
  const result: string[] = [];
  let guard = 0;
  while (cur <= end && guard < 400) {
    const iso = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`;
    if (iso >= todayIso && !blockedDates.has(iso) && weekdays.includes(cur.getDay())) {
      result.push(iso);
    }
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return result;
}

interface GameWizardDraft {
  step: 1 | 2 | 3;
  gameType: GameType | null;
  calendarMonth: string;
  selectedDates: string[];
  repeatFromMonth: string;
  repeatToMonth: string;
  repeatWeekdays: number[];
  outcomes: GameOutcome[];
}

interface EditGameDraft {
  id: string;
  gameType: GameType;
  date: string;
  outcomes: GameOutcome[];
}

function OutcomesEditor({
  outcomes,
  onChange,
}: {
  outcomes: GameOutcome[];
  onChange: (next: GameOutcome[]) => void;
}) {
  const totalRatio = outcomes.reduce((sum, o) => sum + o.winningRatio, 0);

  return (
    <div className="space-y-3">
      <div className="rounded-lg border">
        <div className="grid grid-cols-2 items-center gap-3 border-b bg-muted/60 px-3 py-2 text-xs font-semibold text-muted-foreground">
          <span>Scoops</span>
          <span>Winning chance (%)</span>
        </div>
        <div className="divide-y">
          {outcomes.map((out, idx) => (
            <div key={out.id} className="grid grid-cols-2 items-start gap-3 px-3 py-1.5">
              <div className="relative">
                <Input
                  type="number"
                  min={0}
                  step={1}
                  aria-label={`${out.label} Scoops`}
                  className="h-8 w-full pr-14 text-left tabular-nums"
                  value={out.scoops}
                  onChange={(e) => {
                    const next = [...outcomes];
                    next[idx] = {
                      ...out,
                      scoops: Math.floor(Math.max(0, Number(e.target.value) || 0)),
                    };
                    onChange(next);
                  }}
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                  Scoops
                </span>
              </div>

              <div>
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={1}
                    aria-label={`${out.label} winning chance (%)`}
                    className="h-8 w-full pr-8 text-left tabular-nums"
                    value={out.winningRatio}
                    onChange={(e) => {
                      const val = Math.max(0, Math.floor(Number(e.target.value) || 0));
                      const next = [...outcomes];
                      next[idx] = { ...out, winningRatio: val };
                      onChange(next);
                    }}
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    %
                  </span>
                </div>
                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{
                      width: `${Math.min(100, Math.max(0, out.winningRatio))}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <p
          className={cn(
            "text-sm font-bold tabular-nums",
            totalRatio === 100 ? "text-success" : "text-primary",
          )}
        >
          {totalRatio === 100 ? "Total 100%" : `Total ${totalRatio}% · must add up to 100%`}
        </p>
      </div>
    </div>
  );
}

export function GamesPage() {
  const { games, setGames } = useStore();

  const [gameFilter, setGameFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [detailGame, setDetailGame] = useState<GameSchedule | null>(null);

  const [wizard, setWizard] = useState<GameWizardDraft | null>(null);
  const [wizardError, setWizardError] = useState<string | null>(null);

  const [editDraft, setEditDraft] = useState<EditGameDraft | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GameSchedule | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);

  const filteredGames = useMemo(
    () =>
      games.filter(
        (g) =>
          (gameFilter === "all" || g.gameType === gameFilter) &&
          (statusFilter === "all" || g.status === statusFilter),
      ),
    [games, gameFilter, statusFilter],
  );

  const totalPlays = games.reduce((sum, g) => sum + g.plays, 0);
  const totalScoopsGiven = games.reduce((sum, g) => sum + g.scoopsGiven, 0);
  const scheduledCount = games.filter((g) => g.status === "Scheduled").length;

  const openCreateWizard = () => {
    setWizardError(null);
    setWizard({
      step: 1,
      gameType: null,
      calendarMonth: "2027-01",
      selectedDates: [],
      repeatFromMonth: "2027-01",
      repeatToMonth: "2027-01",
      repeatWeekdays: [],
      outcomes: defaultGameOutcomes.map((o) => ({ ...o })),
    });
  };

  const openEditDialog = (game: GameSchedule) => {
    setEditError(null);
    setEditDraft({
      id: game.id,
      gameType: game.gameType,
      date: game.date,
      outcomes: game.outcomes.map((o) => ({ ...o })),
    });
  };

  const scheduledGameByDate = useMemo(() => {
    const map = new Map<string, GameSchedule>();
    for (const g of games) {
      map.set(g.date, g);
    }
    return map;
  }, [games]);

  const editConflict = useMemo(() => {
    if (!editDraft?.date) return null;
    return games.find((g) => g.id !== editDraft.id && g.date === editDraft.date) ?? null;
  }, [games, editDraft?.id, editDraft?.date]);

  const editDateInvalid = !editDraft?.date || editDraft.date < todayIso || Boolean(editConflict);
  const editTotalRatio = editDraft
    ? editDraft.outcomes.reduce((sum, o) => sum + o.winningRatio, 0)
    : 0;

  const wizardCalendarMonth = wizard?.calendarMonth;
  const wizardSelectedDates = wizard?.selectedDates;

  const calendarCells = useMemo(
    () => (wizardCalendarMonth ? buildCalendarCells(wizardCalendarMonth) : []),
    [wizardCalendarMonth],
  );

  const selectedDates = useMemo(
    () => (wizardSelectedDates ? [...wizardSelectedDates].sort() : []),
    [wizardSelectedDates],
  );

  const totalRatio = wizard ? wizard.outcomes.reduce((sum, o) => sum + o.winningRatio, 0) : 0;

  const toggleDaySelection = (isoDate: string) => {
    if (!wizard) return;
    if (isoDate < todayIso || scheduledGameByDate.has(isoDate)) return;
    setWizardError(null);
    const exists = wizard.selectedDates.includes(isoDate);
    setWizard({
      ...wizard,
      selectedDates: exists
        ? wizard.selectedDates.filter((d) => d !== isoDate)
        : [...wizard.selectedDates, isoDate].sort(),
    });
  };

  const applyRepeatWeekdays = (nextWeekdays: number[], fromMonth: string, toMonth: string) => {
    if (!wizard) return;
    setWizardError(null);
    const blocked = new Set(scheduledGameByDate.keys());
    const matched = expandMonthRangeWeekdays(fromMonth, toMonth, nextWeekdays, todayIso, blocked);
    setWizard({
      ...wizard,
      repeatWeekdays: nextWeekdays,
      repeatFromMonth: fromMonth,
      repeatToMonth: toMonth,
      selectedDates: matched,
    });
  };

  const handleNextStep = () => {
    if (!wizard) return;
    setWizardError(null);
    if (wizard.step === 1) {
      if (!wizard.gameType) {
        setWizardError("Select a game before continuing.");
        return;
      }
      setWizard({ ...wizard, step: 2 });
      return;
    }
    if (wizard.step === 2) {
      if (selectedDates.length === 0) {
        setWizardError("Select at least one day before continuing.");
        return;
      }
      setWizard({ ...wizard, step: 3 });
    }
  };

  const handleSaveWizard = () => {
    if (!wizard || !wizard.gameType) return;
    setWizardError(null);

    if (selectedDates.length === 0) {
      setWizardError("Select at least one calendar date.");
      return;
    }
    const conflicts = selectedDates.filter((dt) => scheduledGameByDate.has(dt));
    if (conflicts.length > 0) {
      setWizardError(
        `Only one game can run per day. Conflicting date(s): ${conflicts.map(formatDisplayDate).join(", ")}`,
      );
      return;
    }
    if (wizard.outcomes.length === 0) {
      setWizardError("Add at least one outcome.");
      return;
    }
    if (wizard.outcomes.some((o) => !Number.isInteger(o.scoops) || o.scoops < 0)) {
      setWizardError("Scoop rewards must be non-negative whole numbers.");
      return;
    }
    if (wizard.outcomes.some((o) => !Number.isInteger(o.winningRatio) || o.winningRatio < 0)) {
      setWizardError("Winning ratios must be non-negative whole numbers.");
      return;
    }
    if (totalRatio !== 100) {
      setWizardError(`Winning chances must total 100% (currently ${totalRatio}%).`);
      return;
    }

    const chosenGame = wizard.gameType;
    const created: GameSchedule[] = selectedDates.map((dt, idx) => ({
      id: `GM-${Date.now().toString().slice(-4)}-${idx + 1}`,
      date: dt,
      gameType: chosenGame,
      outcomes: wizard.outcomes.map((o) => ({ ...o })),
      plays: 0,
      scoopsGiven: 0,
      status: "Scheduled",
      updatedAt: todayIso,
    }));
    setGames((prev) => [...created, ...prev]);
    toast.success(`Scheduled ${chosenGame} on ${created.length} day(s).`);
    setWizard(null);
  };

  const handleSaveEdit = () => {
    if (!editDraft) return;
    setEditError(null);

    if (!editDraft.date) {
      setEditError("Select a date.");
      return;
    }
    if (editDraft.date < todayIso) {
      setEditError("Past days cannot be selected.");
      return;
    }
    if (editConflict) {
      setEditError(
        `Only one game can run per day. ${formatDisplayDate(editDraft.date)} already has ${editConflict.gameType}.`,
      );
      return;
    }
    if (editTotalRatio !== 100) {
      setEditError(`Winning chances must total 100% (currently ${editTotalRatio}%).`);
      return;
    }

    setGames((prev) =>
      prev.map((g) =>
        g.id === editDraft.id
          ? {
              ...g,
              date: editDraft.date,
              outcomes: editDraft.outcomes.map((o) => ({ ...o })),
              updatedAt: todayIso,
            }
          : g,
      ),
    );
    toast.success(`Updated ${editDraft.gameType} for ${formatDisplayDate(editDraft.date)}.`);
    setEditDraft(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    setGames((prev) => prev.filter((g) => g.id !== deleteTarget.id));
    toast.success(`Deleted ${deleteTarget.gameType} on ${formatDisplayDate(deleteTarget.date)}.`);
    setDeleteTarget(null);
  };

  const columns: Column<GameSchedule>[] = [
    {
      key: "date",
      header: "Date",
      sortValue: (g) => g.date,
      className: "whitespace-nowrap font-semibold",
      cell: (g) => formatDisplayDate(g.date),
    },
    {
      key: "gameType",
      header: "Game",
      sortValue: (g) => g.gameType,
      cell: (g) => (
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Gamepad2 className="size-4 text-primary" aria-hidden="true" />
          {g.gameType}
        </span>
      ),
    },
    {
      key: "outcomes",
      header: "Outcomes",
      sortValue: (g) => g.outcomes.length,
      cell: (g) => (
        <span className="text-xs text-muted-foreground">
          {g.outcomes.map((o) => `${o.scoops}`).join(" / ")} Scoops
        </span>
      ),
    },
    {
      key: "plays",
      header: "Plays",
      align: "right",
      sortValue: (g) => g.plays,
      cell: (g) => formatNumber(g.plays),
    },
    {
      key: "scoopsGiven",
      header: "Scoops Given",
      align: "right",
      sortValue: (g) => g.scoopsGiven,
      cell: (g) => formatNumber(g.scoopsGiven),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (g) => g.status,
      cell: (g) => <StatusBadge tone={statusTone[g.status]}>{g.status}</StatusBadge>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      cell: (g) => (
        <div className="inline-flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setDetailGame(g)}>
            <Eye aria-hidden="true" />
            View
          </Button>
          {g.status === "Scheduled" ? (
            <>
              <Button variant="ghost" size="sm" onClick={() => openEditDialog(g)}>
                <Pencil aria-hidden="true" />
                Edit
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="text-primary hover:bg-primary-soft hover:text-primary"
                onClick={() => setDeleteTarget(g)}
              >
                <Trash2 aria-hidden="true" />
                Delete
              </Button>
            </>
          ) : null}
        </div>
      ),
    },
  ];

  const firstFewDates = selectedDates.slice(0, 3).map(formatDisplayDate).join(", ");
  const extraDatesCount = Math.max(0, selectedDates.length - 3);

  return (
    <>
      <PageHeader title={title} description={description}>
        <Button asChild variant="outline">
          <Link to="/reports/$slug" params={{ slug: "engagement-games" }}>
            View game report
            <ArrowRight aria-hidden="true" />
          </Link>
        </Button>
        <Button onClick={openCreateWizard}>
          <Plus aria-hidden="true" />
          Schedule Game
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <KpiCard
          icon={Gamepad2}
          tone="danger"
          label="Scheduled Game Days"
          value={formatNumber(games.length)}
          hint={`${scheduledCount} upcoming · ${games.length - scheduledCount} completed`}
        />
        <KpiCard
          icon={Sparkles}
          tone="info"
          label="Total Plays"
          value={formatNumber(totalPlays)}
          hint="Across all scheduled game days"
        />
        <KpiCard
          icon={Coins}
          tone="success"
          label="Total Scoops Given"
          value={formatNumber(totalScoopsGiven)}
          hint="Fixed Scoop rewards issued"
        />
      </div>

      <SectionCard className="mt-4">
        <DataTable
          data={filteredGames}
          columns={columns}
          rowKey={(g) => g.id}
          searchText={(g) => `${g.gameType} ${g.date} ${g.status}`}
          searchPlaceholder="Search by game or date"
          initialSort={{ key: "date", dir: "asc" }}
          exportName="engagement-games-schedule"
          toolbar={
            <>
              <FilterSelect
                label="Game"
                value={gameFilter}
                onChange={setGameFilter}
                options={[
                  { value: "all", label: "All Games" },
                  ...GAME_TYPES.map((t) => ({ value: t, label: t })),
                ]}
                className="w-full sm:w-[165px]"
              />
              <FilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "all", label: "All Statuses" },
                  { value: "Scheduled", label: "Scheduled" },
                  { value: "Completed", label: "Completed" },
                ]}
                className="w-full sm:w-[145px]"
              />
            </>
          }
        />
      </SectionCard>

      {/* 3-Step Schedule Game Dialog */}
      <Dialog open={Boolean(wizard)} onOpenChange={(open) => (open ? undefined : setWizard(null))}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[720px]">
          {wizard ? (
            <>
              <DialogHeader>
                <DialogTitle>Schedule Engagement Game</DialogTitle>
                <DialogDescription>
                  Step {wizard.step} of 3 ·{" "}
                  {wizard.step === 1
                    ? "Choose game"
                    : wizard.step === 2
                      ? "Choose days"
                      : "Outcomes and winning ratio"}
                </DialogDescription>
              </DialogHeader>

              {wizard.step === 1 ? (
                <div className="grid gap-3.5 py-2 sm:grid-cols-3">
                  {GAME_CARDS.map((card) => {
                    const selected = wizard.gameType === card.type;
                    return (
                      <button
                        key={card.type}
                        type="button"
                        onClick={() => {
                          setWizardError(null);
                          setWizard({ ...wizard, gameType: card.type });
                        }}
                        className={cn(
                          "flex cursor-pointer flex-col items-start gap-3 rounded-xl border p-5 text-left transition-colors",
                          selected
                            ? "border-primary bg-primary-soft/50 ring-1 ring-primary/30"
                            : "hover:bg-accent",
                        )}
                      >
                        <span
                          className={cn(
                            "inline-flex size-10 shrink-0 items-center justify-center rounded-lg",
                            selected ? "bg-primary text-white" : "bg-primary-soft text-primary",
                          )}
                        >
                          <card.icon className="size-5" aria-hidden="true" />
                        </span>
                        <div>
                          <p className="text-sm font-bold">{card.type}</p>
                          <p className="mt-1 text-xs text-muted-foreground">{card.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : null}

              {wizard.step === 2 ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Days
                    </p>
                    <span className="text-xs font-semibold text-foreground tabular-nums">
                      {selectedDates.length} {selectedDates.length === 1 ? "day" : "days"} selected
                    </span>
                  </div>

                  <div className="rounded-xl border p-3">
                    <div className="mb-3 flex items-center justify-between">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label="Previous month"
                        onClick={() =>
                          setWizard({
                            ...wizard,
                            calendarMonth: shiftMonthKey(wizard.calendarMonth, -1),
                          })
                        }
                      >
                        <ChevronLeft aria-hidden="true" />
                      </Button>
                      <span className="text-sm font-bold">
                        {formatMonthTitle(wizard.calendarMonth)}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label="Next month"
                        onClick={() =>
                          setWizard({
                            ...wizard,
                            calendarMonth: shiftMonthKey(wizard.calendarMonth, 1),
                          })
                        }
                      >
                        <ChevronRight aria-hidden="true" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-muted-foreground">
                      {WEEKDAYS.map((wd) => (
                        <div key={wd.idx} className="py-1">
                          {wd.label}
                        </div>
                      ))}
                    </div>

                    <div className="mt-1 grid grid-cols-7 gap-1">
                      {calendarCells.map((iso, cellIdx) => {
                        if (!iso) {
                          return <div key={`empty-${cellIdx}`} className="h-9" />;
                        }
                        const dayNum = Number(iso.slice(-2));
                        const isPast = iso < todayIso;
                        const existing = scheduledGameByDate.get(iso);
                        const isSelected = wizard.selectedDates.includes(iso);

                        if (existing) {
                          return (
                            <Tooltip key={iso}>
                              <TooltipTrigger asChild>
                                <span
                                  tabIndex={0}
                                  title={`Scheduled: ${existing.gameType}`}
                                  className="relative flex h-9 cursor-not-allowed flex-col items-center justify-center rounded-lg bg-muted/60 text-xs font-medium text-muted-foreground"
                                >
                                  <span>{dayNum}</span>
                                  <span
                                    className="mt-0.5 size-1.5 rounded-full bg-muted-foreground/70"
                                    aria-hidden="true"
                                  />
                                </span>
                              </TooltipTrigger>
                              <TooltipContent>{existing.gameType}</TooltipContent>
                            </Tooltip>
                          );
                        }

                        return (
                          <button
                            key={iso}
                            type="button"
                            disabled={isPast}
                            onClick={() => toggleDaySelection(iso)}
                            aria-label={formatDisplayDate(iso)}
                            aria-pressed={isSelected}
                            className={cn(
                              "flex h-9 items-center justify-center rounded-lg text-xs font-medium transition-colors",
                              isPast
                                ? "cursor-not-allowed text-muted-foreground/40"
                                : isSelected
                                  ? "cursor-pointer bg-primary font-bold text-white"
                                  : "cursor-pointer hover:bg-accent",
                            )}
                          >
                            {dayNum}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/20 px-3 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-xs font-semibold text-muted-foreground">
                        Repeat on
                      </span>
                      {WEEKDAYS.map((wd) => {
                        const active = wizard.repeatWeekdays.includes(wd.idx);
                        return (
                          <button
                            key={wd.idx}
                            type="button"
                            onClick={() => {
                              const next = active
                                ? wizard.repeatWeekdays.filter((d) => d !== wd.idx)
                                : [...wizard.repeatWeekdays, wd.idx];
                              applyRepeatWeekdays(
                                next,
                                wizard.repeatFromMonth,
                                wizard.repeatToMonth,
                              );
                            }}
                            className={cn(
                              "cursor-pointer rounded-md border px-2 py-1 text-xs font-medium transition-colors",
                              active
                                ? "border-primary bg-primary text-white"
                                : "bg-background hover:bg-accent",
                            )}
                          >
                            {wd.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="text-muted-foreground">From</span>
                      <Input
                        type="month"
                        aria-label="Repeat from month"
                        value={wizard.repeatFromMonth}
                        onChange={(e) =>
                          applyRepeatWeekdays(
                            wizard.repeatWeekdays,
                            e.target.value,
                            wizard.repeatToMonth < e.target.value
                              ? e.target.value
                              : wizard.repeatToMonth,
                          )
                        }
                        className="h-8 w-[140px] bg-background text-xs"
                      />
                      <span className="text-muted-foreground">To</span>
                      <Input
                        type="month"
                        aria-label="Repeat to month"
                        value={wizard.repeatToMonth}
                        min={wizard.repeatFromMonth}
                        onChange={(e) =>
                          applyRepeatWeekdays(
                            wizard.repeatWeekdays,
                            wizard.repeatFromMonth,
                            e.target.value,
                          )
                        }
                        className="h-8 w-[140px] bg-background text-xs"
                      />
                    </div>
                  </div>
                </div>
              ) : null}

              {wizard.step === 3 ? (
                <div className="space-y-4">
                  <OutcomesEditor
                    outcomes={wizard.outcomes}
                    onChange={(next) => {
                      setWizard({ ...wizard, outcomes: next });
                      setWizardError(null);
                    }}
                  />

                  <div className="rounded-xl border bg-muted/30 p-3.5 text-sm">
                    <p className="font-semibold text-foreground">
                      {wizard.gameType} · {selectedDates.length}{" "}
                      {selectedDates.length === 1 ? "day" : "days"}
                      {firstFewDates ? (
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          ({firstFewDates}
                          {extraDatesCount > 0 ? ` +${extraDatesCount} more` : ""})
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>
              ) : null}

              {wizardError ? (
                <p
                  className="rounded-lg bg-primary-soft p-3 text-xs font-medium text-primary"
                  role="alert"
                >
                  {wizardError}
                </p>
              ) : null}

              <DialogFooter>
                {wizard.step > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setWizardError(null);
                      setWizard({ ...wizard, step: (wizard.step - 1) as 1 | 2 | 3 });
                    }}
                  >
                    Back
                  </Button>
                ) : (
                  <Button type="button" variant="outline" onClick={() => setWizard(null)}>
                    Cancel
                  </Button>
                )}

                {wizard.step < 3 ? (
                  <Button
                    type="button"
                    onClick={handleNextStep}
                    disabled={wizard.step === 1 ? !wizard.gameType : selectedDates.length === 0}
                  >
                    Next
                  </Button>
                ) : (
                  <Button type="button" onClick={handleSaveWizard} disabled={totalRatio !== 100}>
                    <CheckCircle2 aria-hidden="true" />
                    Schedule {selectedDates.length} {selectedDates.length === 1 ? "day" : "days"}
                  </Button>
                )}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Single-Screen Edit Game Day Dialog */}
      <Dialog
        open={Boolean(editDraft)}
        onOpenChange={(open) => {
          if (!open) {
            setEditDraft(null);
            setEditError(null);
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[560px]">
          {editDraft ? (
            <>
              <DialogHeader>
                <DialogTitle>Edit game day</DialogTitle>
                <DialogDescription className="text-sm font-semibold text-foreground">
                  {editDraft.gameType}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-game-date">Date</Label>
                  <Input
                    id="edit-game-date"
                    type="date"
                    min={todayIso}
                    value={editDraft.date}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      setEditDraft({ ...editDraft, date: nextDate });
                      if (nextDate && nextDate < todayIso) {
                        setEditError("Past days cannot be selected.");
                      } else {
                        const conflict = games.find(
                          (g) => g.id !== editDraft.id && g.date === nextDate,
                        );
                        setEditError(
                          conflict
                            ? `Only one game can run per day. ${formatDisplayDate(nextDate)} already has ${conflict.gameType}.`
                            : null,
                        );
                      }
                    }}
                  />
                </div>

                <OutcomesEditor
                  outcomes={editDraft.outcomes}
                  onChange={(next) => {
                    setEditDraft({ ...editDraft, outcomes: next });
                    setEditError(null);
                  }}
                />

                {editError ? (
                  <p
                    className="rounded-lg bg-primary-soft p-3 text-xs font-medium text-primary"
                    role="alert"
                  >
                    {editError}
                  </p>
                ) : null}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditDraft(null);
                    setEditError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleSaveEdit}
                  disabled={editTotalRatio !== 100 || editDateInvalid}
                >
                  <CheckCircle2 aria-hidden="true" />
                  Save changes
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete Scheduled Game Confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => (open ? undefined : setDeleteTarget(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete scheduled game?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget
                ? `Delete ${deleteTarget.gameType} on ${formatDisplayDate(deleteTarget.date)}? This can't be undone.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={handleConfirmDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Game Details Dialog */}
      <Dialog
        open={Boolean(detailGame)}
        onOpenChange={(open) => (open ? undefined : setDetailGame(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          {detailGame ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle>{detailGame.gameType}</DialogTitle>
                  <StatusBadge tone={statusTone[detailGame.status]}>
                    {detailGame.status}
                  </StatusBadge>
                </div>
                <DialogDescription>
                  {detailGame.id} · Scheduled for {formatDisplayDate(detailGame.date)}
                </DialogDescription>
              </DialogHeader>

              <dl className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg border p-2.5">
                  <dt className="text-[11px] text-muted-foreground">Plays</dt>
                  <dd className="mt-0.5 text-base font-bold tabular-nums">
                    {formatNumber(detailGame.plays)}
                  </dd>
                </div>
                <div className="rounded-lg border p-2.5">
                  <dt className="text-[11px] text-muted-foreground">Scoops Given</dt>
                  <dd className="mt-0.5 text-base font-bold tabular-nums">
                    {formatNumber(detailGame.scoopsGiven)}
                  </dd>
                </div>
                <div className="rounded-lg border p-2.5">
                  <dt className="text-[11px] text-muted-foreground">Expected / 100</dt>
                  <dd className="mt-0.5 text-base font-bold tabular-nums">
                    {formatNumber(expectedScoopsPer100(detailGame.outcomes))}
                  </dd>
                </div>
              </dl>

              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/60">
                      <th className="h-8 px-3 text-left text-xs font-semibold text-muted-foreground">
                        Outcome
                      </th>
                      <th className="h-8 px-3 text-right text-xs font-semibold text-muted-foreground">
                        Scoops
                      </th>
                      <th className="h-8 px-3 text-right text-xs font-semibold text-muted-foreground">
                        Ratio
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {detailGame.outcomes.map((o) => (
                      <tr key={o.id} className="border-b last:border-b-0">
                        <td className="px-3 py-2">{o.label}</td>
                        <td className="px-3 py-2 text-right tabular-nums">
                          {formatNumber(o.scoops)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums">{o.winningRatio}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
