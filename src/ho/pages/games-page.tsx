import {
  Calendar,
  CheckCircle2,
  Coins,
  Eye,
  Gamepad2,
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
import { formatNumber } from "@/lib/format";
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

const title = "Engagement Games";
const description =
  "Schedule game days, configure fixed Scoop outcomes and winning ratios, and review game reports.";

const statusTone: Record<GameStatus, Tone> = {
  Completed: "success",
  Scheduled: "info",
  Draft: "neutral",
};

const WEEKDAYS = [
  { idx: 1, label: "Mon" },
  { idx: 2, label: "Tue" },
  { idx: 3, label: "Wed" },
  { idx: 4, label: "Thu" },
  { idx: 5, label: "Fri" },
  { idx: 6, label: "Sat" },
  { idx: 0, label: "Sun" },
] as const;

function expandDateRange(start: string, end: string, weekdays: number[]): string[] {
  if (!start || !end || end < start || weekdays.length === 0) return [];
  const dates: string[] = [];
  const cur = new Date(`${start}T00:00:00`);
  const endDt = new Date(`${end}T00:00:00`);
  if (Number.isNaN(cur.getTime()) || Number.isNaN(endDt.getTime())) return [];
  let guard = 0;
  while (cur <= endDt && guard < 120) {
    if (weekdays.includes(cur.getDay())) {
      dates.push(cur.toISOString().slice(0, 10));
    }
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return dates;
}

interface GameWizardDraft {
  mode: "create" | "edit";
  editingId: string | null;
  step: 1 | 2 | 3 | 4;
  gameType: GameType;
  scheduleMode: "specific" | "range";
  dateInput: string;
  specificDates: string[];
  rangeStart: string;
  rangeEnd: string;
  rangeWeekdays: number[];
  outcomes: GameOutcome[];
}

export function GamesPage() {
  const { games, setGames } = useStore();

  const [gameFilter, setGameFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [reportScope, setReportScope] = useState<"per-day" | "per-game">("per-day");
  const [detailGame, setDetailGame] = useState<GameSchedule | null>(null);

  const [wizard, setWizard] = useState<GameWizardDraft | null>(null);
  const [wizardError, setWizardError] = useState<string | null>(null);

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
      mode: "create",
      editingId: null,
      step: 1,
      gameType: "Spin the Wheel",
      scheduleMode: "specific",
      dateInput: "2027-01-26",
      specificDates: ["2027-01-26"],
      rangeStart: "2027-01-20",
      rangeEnd: "2027-01-31",
      rangeWeekdays: [2, 5],
      outcomes: defaultGameOutcomes.map((o) => ({ ...o })),
    });
  };

  const openEditWizard = (game: GameSchedule) => {
    setWizardError(null);
    setWizard({
      mode: "edit",
      editingId: game.id,
      step: 1,
      gameType: game.gameType,
      scheduleMode: "specific",
      dateInput: game.date,
      specificDates: [game.date],
      rangeStart: game.date,
      rangeEnd: game.date,
      rangeWeekdays: [new Date(`${game.date}T00:00:00`).getDay()],
      outcomes: game.outcomes.map((o) => ({ ...o })),
    });
  };

  const selectedDates = useMemo(() => {
    if (!wizard) return [];
    if (wizard.scheduleMode === "specific") {
      return [...new Set(wizard.specificDates)].sort();
    }
    return expandDateRange(wizard.rangeStart, wizard.rangeEnd, wizard.rangeWeekdays);
  }, [wizard]);

  const conflictingDates = useMemo(() => {
    if (!wizard) return [];
    return selectedDates.filter((dt) =>
      games.some((g) => g.date === dt && g.id !== wizard.editingId),
    );
  }, [wizard, selectedDates, games]);

  const totalRatio = wizard ? wizard.outcomes.reduce((sum, o) => sum + o.winningRatio, 0) : 0;
  const expectedPer100 = wizard ? expectedScoopsPer100(wizard.outcomes) : 0;

  const handleNextStep = () => {
    if (!wizard) return;
    setWizardError(null);
    if (wizard.step === 2) {
      if (selectedDates.length === 0) {
        setWizardError("Select at least one calendar date before continuing.");
        return;
      }
      if (conflictingDates.length > 0) {
        setWizardError(
          `Only one game can run per day. Conflicting date(s): ${conflictingDates.join(", ")}`,
        );
        return;
      }
    }
    if (wizard.step === 3) {
      if (wizard.outcomes.length === 0) {
        setWizardError("Add at least one Scoop outcome.");
        return;
      }
      if (wizard.outcomes.some((o) => !Number.isInteger(o.scoops) || o.scoops < 0)) {
        setWizardError("All outcome Scoop values must be non-negative whole numbers.");
        return;
      }
    }
    setWizard({ ...wizard, step: (wizard.step + 1) as 1 | 2 | 3 | 4 });
  };

  const handleSaveWizard = () => {
    if (!wizard) return;
    setWizardError(null);

    if (selectedDates.length === 0) {
      setWizardError("Select at least one calendar date.");
      return;
    }
    if (conflictingDates.length > 0) {
      setWizardError(
        `Only one game can run per day. Conflicting date(s): ${conflictingDates.join(", ")}`,
      );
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
      setWizardError(`Winning ratios must total exactly 100 (currently ${totalRatio}).`);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    if (wizard.mode === "edit" && wizard.editingId) {
      const targetDate = selectedDates[0]!;
      setGames((prev) =>
        prev.map((g) =>
          g.id === wizard.editingId
            ? {
                ...g,
                date: targetDate,
                gameType: wizard.gameType,
                outcomes: wizard.outcomes.map((o) => ({ ...o })),
                updatedAt: today,
              }
            : g,
        ),
      );
      toast.success(`Updated ${wizard.gameType} for ${targetDate}.`);
    } else {
      const created: GameSchedule[] = selectedDates.map((dt, idx) => ({
        id: `GM-${Date.now().toString().slice(-4)}-${idx + 1}`,
        date: dt,
        gameType: wizard.gameType,
        outcomes: wizard.outcomes.map((o) => ({ ...o })),
        plays: 0,
        scoopsGiven: 0,
        status: "Scheduled",
        updatedAt: today,
      }));
      setGames((prev) => [...created, ...prev]);
      toast.success(`Scheduled ${wizard.gameType} on ${created.length} date(s).`);
    }
    setWizard(null);
  };

  const columns: Column<GameSchedule>[] = [
    {
      key: "date",
      header: "Date",
      sortValue: (g) => g.date,
      className: "whitespace-nowrap font-semibold",
      cell: (g) => g.date,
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
          <Button variant="ghost" size="sm" onClick={() => openEditWizard(g)}>
            <Pencil aria-hidden="true" />
            Edit
          </Button>
        </div>
      ),
    },
  ];

  // Per-game aggregated report rows
  const perGameRows = useMemo(() => {
    return GAME_TYPES.map((gt) => {
      const matching = games.filter((g) => g.gameType === gt);
      const plays = matching.reduce((s, g) => s + g.plays, 0);
      const scoopsGiven = matching.reduce((s, g) => s + g.scoopsGiven, 0);
      const expectedTotal = matching.reduce(
        (s, g) => s + Math.round((g.plays * expectedScoopsPer100(g.outcomes)) / 100),
        0,
      );
      return {
        id: gt,
        gameType: gt,
        days: matching.length,
        plays,
        scoopsGiven,
        expectedTotal,
      };
    });
  }, [games]);

  const perDayColumns: Column<GameSchedule>[] = [
    { key: "date", header: "Date", sortValue: (g) => g.date, cell: (g) => g.date },
    { key: "game", header: "Game", sortValue: (g) => g.gameType, cell: (g) => g.gameType },
    {
      key: "plays",
      header: "Total Plays",
      align: "right",
      sortValue: (g) => g.plays,
      cell: (g) => formatNumber(g.plays),
    },
    {
      key: "expected",
      header: "Expected Scoops",
      align: "right",
      sortValue: (g) => Math.round((g.plays * expectedScoopsPer100(g.outcomes)) / 100),
      cell: (g) =>
        g.plays > 0
          ? formatNumber(Math.round((g.plays * expectedScoopsPer100(g.outcomes)) / 100))
          : "—",
    },
    {
      key: "actual",
      header: "Actual Scoops Given",
      align: "right",
      sortValue: (g) => g.scoopsGiven,
      cell: (g) => formatNumber(g.scoopsGiven),
    },
  ];

  const perGameColumns: Column<(typeof perGameRows)[number]>[] = [
    {
      key: "game",
      header: "Game",
      sortValue: (r) => r.gameType,
      cell: (r) => <span className="font-semibold">{r.gameType}</span>,
    },
    {
      key: "days",
      header: "Scheduled Days",
      align: "right",
      sortValue: (r) => r.days,
      cell: (r) => formatNumber(r.days),
    },
    {
      key: "plays",
      header: "Total Plays",
      align: "right",
      sortValue: (r) => r.plays,
      cell: (r) => formatNumber(r.plays),
    },
    {
      key: "expected",
      header: "Expected Scoops",
      align: "right",
      sortValue: (r) => r.expectedTotal,
      cell: (r) => (r.plays > 0 ? formatNumber(r.expectedTotal) : "—"),
    },
    {
      key: "actual",
      header: "Actual Scoops Given",
      align: "right",
      sortValue: (r) => r.scoopsGiven,
      cell: (r) => formatNumber(r.scoopsGiven),
    },
  ];

  return (
    <>
      <PageHeader title={title} description={description}>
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

      <Tabs defaultValue="schedule" className="mt-4">
        <TabsList>
          <TabsTrigger value="schedule">Scheduled Games</TabsTrigger>
          <TabsTrigger value="reports">Game Reports</TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="mt-3">
          <SectionCard>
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
        </TabsContent>

        <TabsContent value="reports" className="mt-3">
          <SectionCard
            title="Engagement Game Reports"
            description="Compare expected Scoops (based on winning ratios) against actual Scoops given."
            action={
              <div className="flex items-center gap-1.5">
                <Button
                  size="sm"
                  variant={reportScope === "per-day" ? "default" : "outline"}
                  onClick={() => setReportScope("per-day")}
                >
                  Per Day
                </Button>
                <Button
                  size="sm"
                  variant={reportScope === "per-game" ? "default" : "outline"}
                  onClick={() => setReportScope("per-game")}
                >
                  Per Game
                </Button>
              </div>
            }
          >
            {reportScope === "per-day" ? (
              <DataTable
                data={games}
                columns={perDayColumns}
                rowKey={(g) => g.id}
                exportName="game-report-per-day"
              />
            ) : (
              <DataTable
                data={perGameRows}
                columns={perGameColumns}
                rowKey={(r) => r.id}
                exportName="game-report-per-game"
              />
            )}
          </SectionCard>
        </TabsContent>
      </Tabs>

      {/* 4-Step Create/Edit Game Wizard */}
      <Dialog open={Boolean(wizard)} onOpenChange={(open) => (open ? undefined : setWizard(null))}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          {wizard ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  {wizard.mode === "edit" ? "Edit Game Schedule" : "Schedule Engagement Game"}
                </DialogTitle>
                <DialogDescription>
                  Step {wizard.step} of 4 ·{" "}
                  {wizard.step === 1
                    ? "Select Game"
                    : wizard.step === 2
                      ? "Select Game Days"
                      : wizard.step === 3
                        ? "Configure Fixed Scoop Outcomes"
                        : "Configure Winning Ratios & Expected Scoops"}
                </DialogDescription>
              </DialogHeader>

              {wizard.step === 1 ? (
                <div className="grid gap-3 sm:grid-cols-3">
                  {GAME_TYPES.map((gt) => (
                    <button
                      key={gt}
                      type="button"
                      onClick={() => setWizard({ ...wizard, gameType: gt })}
                      className={`cursor-pointer rounded-xl border p-4 text-left transition-colors ${
                        wizard.gameType === gt
                          ? "border-primary bg-primary-soft/50 ring-1 ring-primary/30"
                          : "hover:bg-accent"
                      }`}
                    >
                      <Gamepad2 className="size-5 text-primary" aria-hidden="true" />
                      <p className="mt-2 text-sm font-bold">{gt}</p>
                    </button>
                  ))}
                </div>
              ) : null}

              {wizard.step === 2 ? (
                <div className="space-y-4">
                  {wizard.mode === "create" ? (
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={wizard.scheduleMode === "specific" ? "default" : "outline"}
                        onClick={() => setWizard({ ...wizard, scheduleMode: "specific" })}
                      >
                        Specific Dates
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant={wizard.scheduleMode === "range" ? "default" : "outline"}
                        onClick={() => setWizard({ ...wizard, scheduleMode: "range" })}
                      >
                        Date Range + Weekdays
                      </Button>
                    </div>
                  ) : null}

                  {wizard.scheduleMode === "specific" ? (
                    <div className="space-y-2">
                      <Label htmlFor="game-date-input">Add Date</Label>
                      <div className="flex gap-2">
                        <Input
                          id="game-date-input"
                          type="date"
                          value={wizard.dateInput}
                          onChange={(e) => setWizard({ ...wizard, dateInput: e.target.value })}
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            if (!wizard.dateInput) return;
                            if (wizard.mode === "edit") {
                              setWizard({ ...wizard, specificDates: [wizard.dateInput] });
                            } else if (!wizard.specificDates.includes(wizard.dateInput)) {
                              setWizard({
                                ...wizard,
                                specificDates: [...wizard.specificDates, wizard.dateInput].sort(),
                              });
                            }
                          }}
                        >
                          {wizard.mode === "edit" ? "Set Date" : "Add"}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1.5">
                          <Label htmlFor="range-start">Start Date</Label>
                          <Input
                            id="range-start"
                            type="date"
                            value={wizard.rangeStart}
                            onChange={(e) => setWizard({ ...wizard, rangeStart: e.target.value })}
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label htmlFor="range-end">End Date</Label>
                          <Input
                            id="range-end"
                            type="date"
                            value={wizard.rangeEnd}
                            onChange={(e) => setWizard({ ...wizard, rangeEnd: e.target.value })}
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <Label>Weekdays</Label>
                        <div className="flex flex-wrap gap-2">
                          {WEEKDAYS.map((wd) => (
                            <label
                              key={wd.idx}
                              className="flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs"
                            >
                              <Checkbox
                                checked={wizard.rangeWeekdays.includes(wd.idx)}
                                onCheckedChange={(checked) =>
                                  setWizard({
                                    ...wizard,
                                    rangeWeekdays: checked
                                      ? [...wizard.rangeWeekdays, wd.idx]
                                      : wizard.rangeWeekdays.filter((d) => d !== wd.idx),
                                  })
                                }
                              />
                              {wd.label}
                            </label>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="rounded-lg border p-3">
                    <p className="text-xs font-semibold text-muted-foreground">
                      Selected Dates ({selectedDates.length})
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {selectedDates.map((dt) => {
                        const conflict = conflictingDates.includes(dt);
                        return (
                          <span
                            key={dt}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium ${
                              conflict
                                ? "border-primary bg-primary-soft text-primary"
                                : "bg-muted/40"
                            }`}
                          >
                            <Calendar className="size-3" aria-hidden="true" />
                            {dt}
                            {wizard.scheduleMode === "specific" &&
                            wizard.specificDates.length > 1 ? (
                              <button
                                type="button"
                                className="ml-1 cursor-pointer text-muted-foreground hover:text-foreground"
                                onClick={() =>
                                  setWizard({
                                    ...wizard,
                                    specificDates: wizard.specificDates.filter((d) => d !== dt),
                                  })
                                }
                                aria-label={`Remove ${dt}`}
                              >
                                ×
                              </button>
                            ) : null}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : null}

              {wizard.step === 3 ? (
                <div className="space-y-3">
                  {wizard.outcomes.map((out, idx) => (
                    <div
                      key={out.id}
                      className="grid grid-cols-[1fr_140px_auto] items-center gap-2"
                    >
                      <Input
                        value={out.label}
                        onChange={(e) => {
                          const next = [...wizard.outcomes];
                          next[idx] = { ...out, label: e.target.value };
                          setWizard({ ...wizard, outcomes: next });
                        }}
                        placeholder="Outcome label"
                      />
                      <Input
                        type="number"
                        min={0}
                        step={1}
                        value={out.scoops}
                        onChange={(e) => {
                          const next = [...wizard.outcomes];
                          next[idx] = { ...out, scoops: Math.max(0, Number(e.target.value) || 0) };
                          setWizard({ ...wizard, outcomes: next });
                        }}
                        placeholder="Scoops"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={wizard.outcomes.length <= 1}
                        onClick={() =>
                          setWizard({
                            ...wizard,
                            outcomes: wizard.outcomes.filter((item) => item.id !== out.id),
                          })
                        }
                        aria-label={`Remove ${out.label}`}
                      >
                        <Trash2 className="size-4" aria-hidden="true" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setWizard({
                        ...wizard,
                        outcomes: [
                          ...wizard.outcomes,
                          {
                            id: `out-${Date.now()}`,
                            label: `Outcome ${wizard.outcomes.length + 1}`,
                            scoops: 10,
                            winningRatio: 0,
                          },
                        ],
                      })
                    }
                  >
                    <Plus aria-hidden="true" />
                    Add Outcome
                  </Button>
                </div>
              ) : null}

              {wizard.step === 4 ? (
                <div className="space-y-4">
                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b bg-muted/60">
                          <th className="h-9 px-3 text-left text-xs font-semibold text-muted-foreground">
                            Outcome
                          </th>
                          <th className="h-9 px-3 text-right text-xs font-semibold text-muted-foreground">
                            Scoops
                          </th>
                          <th className="h-9 px-3 text-right text-xs font-semibold text-muted-foreground">
                            Winning Ratio (/100)
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {wizard.outcomes.map((out, idx) => (
                          <tr key={out.id} className="border-b last:border-b-0">
                            <td className="px-3 py-2 font-medium">{out.label}</td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {formatNumber(out.scoops)}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <Input
                                type="number"
                                min={0}
                                max={100}
                                step={1}
                                className="ml-auto h-8 w-24 text-right tabular-nums"
                                value={out.winningRatio}
                                onChange={(e) => {
                                  const val = Math.max(0, Math.floor(Number(e.target.value) || 0));
                                  const next = [...wizard.outcomes];
                                  next[idx] = { ...out, winningRatio: val };
                                  setWizard({ ...wizard, outcomes: next });
                                  setWizardError(null);
                                }}
                              />
                            </td>
                          </tr>
                        ))}
                        <tr className="bg-muted/40 font-bold">
                          <td className="px-3 py-2">Total</td>
                          <td className="px-3 py-2" />
                          <td
                            className={`px-3 py-2 text-right tabular-nums ${totalRatio === 100 ? "text-success" : "text-primary"}`}
                          >
                            {totalRatio} / 100
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div className="rounded-lg border bg-muted/30 p-3 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Expected Scoops per 100 plays
                    </p>
                    <p className="mt-1 text-xl font-extrabold tabular-nums text-primary">
                      {formatNumber(expectedPer100)} Scoops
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
                      setWizard({ ...wizard, step: (wizard.step - 1) as 1 | 2 | 3 | 4 });
                    }}
                  >
                    Back
                  </Button>
                ) : (
                  <Button type="button" variant="outline" onClick={() => setWizard(null)}>
                    Cancel
                  </Button>
                )}

                {wizard.step < 4 ? (
                  <Button type="button" onClick={handleNextStep}>
                    Next
                  </Button>
                ) : (
                  <Button type="button" onClick={handleSaveWizard}>
                    <CheckCircle2 aria-hidden="true" />
                    Save Schedule
                  </Button>
                )}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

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
                  {detailGame.id} · Scheduled for {detailGame.date}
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
