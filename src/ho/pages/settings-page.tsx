import {
  Bell,
  Calendar,
  Database,
  History,
  Lock,
  Plus,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserCog,
} from "lucide-react";
import { useMemo, useState } from "react";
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
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatNumber, formatScoopRate, percent } from "@/lib/format";
import {
  initialSettings,
  PERMISSION_KEYS,
  PERMISSION_ROLES,
  SETTINGS_NOTIFICATION_TOPICS,
  type NotificationTopic,
  type PermissionKey,
  type PermissionRole,
  type SeasonConfig,
  type Settings,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";

const title = "Settings";
const description =
  "Manage programme configuration, administrator preferences and dashboard settings.";

const ADMIN_ONLY_PERMISSIONS: ReadonlySet<PermissionKey> = new Set([
  "Manage Users",
  "Manage Regions",
  "Manage Scoops",
  "Manage Rewards",
  "Manage Scoop Rules",
  "Manage Broadcasts",
  "Manage Settings",
]);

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
  const { settings, setSettings, regions, seasons, setSeasons, monthlyData } = useStore();

  const [draft, setDraft] = useState<Settings>(() => structuredClone(settings));
  const [seasonPlanInput, setSeasonPlanInput] = useState<string>(() => String(settings.seasonPlan));
  const [scoopRateInput, setScoopRateInput] = useState<string>(() =>
    String(settings.scoopsPerRupee),
  );
  const [tdsPercentInput, setTdsPercentInput] = useState<string>(() => String(settings.tdsPercent));
  const [searchQuery, setSearchQuery] = useState("");
  const [seasonConfirmOpen, setSeasonConfirmOpen] = useState(false);
  const [scoopRateConfirmOpen, setScoopRateConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [createSeasonOpen, setCreateSeasonOpen] = useState(false);
  const [newSeasonName, setNewSeasonName] = useState("");
  const [newSeasonYear, setNewSeasonYear] = useState("2027");
  const [newSeasonMonths, setNewSeasonMonths] = useState<string[]>([]);
  const [seasonDialogError, setSeasonDialogError] = useState<string | null>(null);

  const parsedScoopRate =
    scoopRateInput !== "" && /^\d+$/.test(scoopRateInput) ? Number(scoopRateInput) : null;
  const scoopRateError =
    scoopRateInput === ""
      ? "Enter a whole number greater than zero."
      : parsedScoopRate === null || parsedScoopRate <= 0
        ? "Scoops per ₹1 must be at least 1."
        : null;

  const parsedTdsPercent =
    tdsPercentInput !== "" && /^\d+$/.test(tdsPercentInput) ? Number(tdsPercentInput) : null;
  const tdsPercentError =
    tdsPercentInput === ""
      ? "Enter a whole number between 0 and 100."
      : parsedTdsPercent === null || parsedTdsPercent < 0 || parsedTdsPercent > 100
        ? "TDS percentage must be between 0 and 100."
        : null;

  const parsedSeasonPlan =
    seasonPlanInput !== "" && /^\d+$/.test(seasonPlanInput) ? Number(seasonPlanInput) : null;
  const seasonPlanError =
    seasonPlanInput === ""
      ? "Enter a whole number greater than zero."
      : parsedSeasonPlan === null || parsedSeasonPlan <= 0
        ? "Total season target must be greater than zero."
        : null;

  const totalPlacements = useMemo(
    () => regions.reduce((sum, r) => sum + r.season.placements, 0),
    [regions],
  );
  const seasonProgress =
    parsedSeasonPlan !== null && parsedSeasonPlan > 0
      ? percent(totalPlacements, parsedSeasonPlan)
      : 0;

  const matchesSearch = (keywords: string) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return keywords.toLowerCase().includes(q);
  };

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
    if (candidate.seasonEnd < candidate.seasonStart) {
      toast.error("Season end date cannot be earlier than start date.");
      return;
    }
    if (!Number.isInteger(candidate.seasonPlan) || candidate.seasonPlan <= 0) {
      toast.error("Total season target must be a whole number greater than zero.");
      return;
    }
    if (candidate.adminName.trim().length < 2 || !candidate.adminEmail.includes("@")) {
      toast.error("Enter a valid administrator name and email address.");
      return;
    }
    const updated = appendAudit(candidate, section, action);
    setDraft(updated);
    setSeasonPlanInput(String(updated.seasonPlan));
    setScoopRateInput(String(updated.scoopsPerRupee));
    setSettings(updated);
    toast.success(`${section} saved (demo mode).`);
  };

  const cancelDraftChanges = () => {
    setDraft(structuredClone(settings));
    setSeasonPlanInput(String(settings.seasonPlan));
    setScoopRateInput(String(settings.scoopsPerRupee));
    toast.info("Unsaved changes discarded.");
  };

  const handleConfirmReset = () => {
    const fresh = appendAudit(
      structuredClone(initialSettings),
      "System",
      "Reset demo settings to defaults",
    );
    setDraft(fresh);
    setSeasonPlanInput(String(fresh.seasonPlan));
    setScoopRateInput(String(fresh.scoopsPerRupee));
    setSettings(fresh);
    setResetConfirmOpen(false);
    toast.success("Demo settings reset to defaults.");
  };

  const toggleNewSeasonMonth = (monthKey: string) => {
    setSeasonDialogError(null);
    setNewSeasonMonths((prev) =>
      prev.includes(monthKey) ? prev.filter((m) => m !== monthKey) : [...prev, monthKey].sort(),
    );
  };

  const handleCreateSeason = () => {
    const trimmed = newSeasonName.trim();
    if (trimmed.length < 3) {
      setSeasonDialogError("Enter a season name (at least 3 characters).");
      return;
    }
    if (seasons.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setSeasonDialogError("A season with this name already exists.");
      return;
    }
    if (newSeasonMonths.length === 0) {
      setSeasonDialogError("Select at least one calendar month for the season.");
      return;
    }
    const created: SeasonConfig = {
      id: `SEA-${String(seasons.length + 1).padStart(2, "0")}`,
      name: trimmed,
      months: [...newSeasonMonths].sort(),
      status: "Active",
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
    setCreateSeasonOpen(false);
    setNewSeasonName("");
    setNewSeasonMonths([]);
    toast.success(`Season "${created.name}" created.`);
  };

  const toggleNotification = (topic: NotificationTopic, channel: "pwaPush" | "sms") => {
    setDraft((prev) => ({
      ...prev,
      notifications: {
        ...prev.notifications,
        [topic]: {
          ...prev.notifications[topic],
          [channel]: !prev.notifications[topic][channel],
        },
      },
    }));
  };

  const isPermissionLocked = (role: PermissionRole, perm: PermissionKey): boolean => {
    if (role === "HO Admin") return true;
    if (ADMIN_ONLY_PERMISSIONS.has(perm)) return true;
    if (role !== "ASM" && perm === "View Reports") return true;
    return false;
  };

  const togglePermission = (role: PermissionRole, perm: PermissionKey) => {
    if (isPermissionLocked(role, perm)) return;
    setDraft((prev) => ({
      ...prev,
      rolePermissions: {
        ...prev.rolePermissions,
        [role]: {
          ...prev.rolePermissions[role],
          [perm]: !prev.rolePermissions[role][perm],
        },
      },
    }));
  };

  return (
    <>
      <PageHeader title={title} description={description}>
        <StatusBadge
          tone="neutral"
          dot={false}
          className="border border-dashed bg-card px-2.5 py-1"
        >
          Demo / Mock Data
        </StatusBadge>
        <Button
          variant="outline"
          onClick={() => setResetConfirmOpen(true)}
          className="w-full sm:w-auto"
        >
          <RotateCcw aria-hidden="true" />
          Reset Demo Settings
        </Button>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5 rounded-xl border bg-card px-4 py-3 text-xs text-muted-foreground shadow-card flex-1">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p>
            <span className="font-semibold text-foreground">Demo configuration only:</span> Changes
            persist in your current browser session without modifying real authentication or
            notification services.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search settings"
            aria-label="Search settings"
            className="h-10 bg-card pl-9"
          />
        </div>
      </div>

      <Tabs defaultValue="programme" className="mt-2">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="programme">Programme & Season</TabsTrigger>
          <TabsTrigger value="notifications">Notifications</TabsTrigger>
          <TabsTrigger value="access">Profile & Permissions</TabsTrigger>
          <TabsTrigger value="audit">Audit & System</TabsTrigger>
        </TabsList>

        {/* TAB 1: PROGRAMME, SEASON & DATA REFRESH */}
        <TabsContent value="programme" className="space-y-6">
          {matchesSearch("general programme name organisation currency conversion scoops tds") ? (
            <SectionCard
              title="General settings"
              description="Core Scoop Club programme identity and conversion parameters (demo configuration)."
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="set-prog-name">Programme Name</Label>
                  <Input
                    id="set-prog-name"
                    value={draft.programmeName}
                    onChange={(e) => setDraft({ ...draft, programmeName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-org">Organisation</Label>
                  <Input
                    id="set-org"
                    value={draft.organisation}
                    onChange={(e) => setDraft({ ...draft, organisation: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-prog-status">Programme Status</Label>
                  <Select
                    value={draft.programmeStatus}
                    onValueChange={(value) =>
                      setDraft({ ...draft, programmeStatus: value as "Active" | "Inactive" })
                    }
                  >
                    <SelectTrigger id="set-prog-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-currency">Default Currency</Label>
                  <Input
                    id="set-currency"
                    value={draft.currency}
                    readOnly
                    className="bg-muted/40"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-conversion">Scoop Value (Scoops per ₹1)</Label>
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
                    Current:{" "}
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
                    <Label htmlFor="set-tds">TDS Percentage (%)</Label>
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
                      "General Settings",
                      tdsChanged
                        ? `Updated TDS percentage from ${settings.tdsPercent}% to ${parsedTdsPercent}%`
                        : "Updated general programme settings",
                      nextDraft,
                    );
                  }}
                >
                  <Save aria-hidden="true" />
                  Save General Settings
                </Button>
              </div>
            </SectionCard>
          ) : null}

          {matchesSearch("season setup months january april 2027 create") ? (
            <SectionCard
              title="Season setup"
              description="Seasons aggregate targets and placements across selected calendar months."
              action={
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSeasonDialogError(null);
                    setNewSeasonName("");
                    setNewSeasonMonths([]);
                    setCreateSeasonOpen(true);
                  }}
                >
                  <Plus aria-hidden="true" />
                  Create Season
                </Button>
              }
            >
              <div className="space-y-3">
                {seasons.map((season) => {
                  const seasonTargetTotal = season.months.reduce(
                    (sum, key) => sum + (monthlyData[key]?.target ?? 0),
                    0,
                  );
                  const seasonPlacedTotal = season.months.reduce(
                    (sum, key) => sum + (monthlyData[key]?.placements ?? 0),
                    0,
                  );
                  return (
                    <div key={season.id} className="rounded-xl border p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-bold">{season.name}</p>
                            <StatusBadge tone={season.status === "Active" ? "success" : "neutral"}>
                              {season.status}
                            </StatusBadge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            Included months ({season.months.length}):{" "}
                            <span className="font-medium text-foreground">
                              {season.months.map(formatMonthKey).join(", ")}
                            </span>
                          </p>
                        </div>
                        <div className="text-right text-xs">
                          <p className="text-muted-foreground">Calculated Season Total</p>
                          <p className="mt-0.5 text-sm font-bold tabular-nums">
                            {formatNumber(seasonPlacedTotal)} / {formatNumber(seasonTargetTotal)}{" "}
                            placements
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </SectionCard>
          ) : null}

          {matchesSearch("season name start end target progress status") ? (
            <SectionCard
              title="Season settings"
              description="Editing season settings requires confirmation and never resets Scoops balances or historical records."
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2 sm:col-span-2 lg:col-span-1">
                  <Label htmlFor="set-season-name">Season Name</Label>
                  <Input
                    id="set-season-name"
                    value={draft.seasonName}
                    onChange={(e) => setDraft({ ...draft, seasonName: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-season-start">Season Start Date</Label>
                  <Input
                    id="set-season-start"
                    type="date"
                    value={draft.seasonStart}
                    onChange={(e) => setDraft({ ...draft, seasonStart: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-season-end">Season End Date</Label>
                  <Input
                    id="set-season-end"
                    type="date"
                    value={draft.seasonEnd}
                    onChange={(e) => setDraft({ ...draft, seasonEnd: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-season-status">Season Status</Label>
                  <Select
                    value={draft.seasonStatus}
                    onValueChange={(value) =>
                      setDraft({ ...draft, seasonStatus: value as "Active" | "Paused" | "Closed" })
                    }
                  >
                    <SelectTrigger id="set-season-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Active">Active</SelectItem>
                      <SelectItem value="Paused">Paused</SelectItem>
                      <SelectItem value="Closed">Closed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="set-season-target">Total Season Target (Placements)</Label>
                  <Input
                    id="set-season-target"
                    type="text"
                    inputMode="numeric"
                    value={seasonPlanInput}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (!/^\d*$/.test(raw)) return;
                      const cleaned = raw.replace(/^0+(?=\d)/, "");
                      setSeasonPlanInput(cleaned);
                    }}
                    placeholder="e.g. 51000"
                    aria-invalid={Boolean(seasonPlanError)}
                  />
                  {seasonPlanError ? (
                    <p className="text-xs font-medium text-primary" role="alert">
                      {seasonPlanError}
                    </p>
                  ) : null}
                </div>
                <div className="space-y-2">
                  <Label>Season Progress (Demo)</Label>
                  <div className="rounded-lg border p-2.5">
                    <div className="flex justify-between text-xs font-semibold tabular-nums">
                      <span>{formatNumber(totalPlacements)} placed</span>
                      <span>{seasonPlanError ? "—" : `${seasonProgress}%`}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${seasonPlanError ? 0 : Math.min(100, seasonProgress)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={cancelDraftChanges}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    if (seasonPlanError || parsedSeasonPlan === null) {
                      toast.error(
                        seasonPlanError ?? "Total season target must be greater than zero.",
                      );
                      return;
                    }
                    if (draft.seasonEnd < draft.seasonStart) {
                      toast.error("Season end date cannot be earlier than start date.");
                      return;
                    }
                    setDraft((prev) => ({ ...prev, seasonPlan: parsedSeasonPlan }));
                    setSeasonConfirmOpen(true);
                  }}
                >
                  <Calendar aria-hidden="true" />
                  Save Season Settings
                </Button>
              </div>
            </SectionCard>
          ) : null}

          {matchesSearch("data refresh excel csv upload") ? (
            <SectionCard
              title="Data refresh settings"
              description="Displayed configuration is a demo preference only — no automated upload job runs."
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="set-data-source">Data Source</Label>
                  <Select
                    value={draft.dataSource}
                    onValueChange={(value) =>
                      setDraft({ ...draft, dataSource: value as "Excel / CSV upload" })
                    }
                  >
                    <SelectTrigger id="set-data-source">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Excel / CSV upload">Excel / CSV upload</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Last Successful Refresh</p>
                  <p className="mt-1 text-sm font-semibold">{draft.lastSuccessfulRefresh}</p>
                </div>
                <div className="rounded-lg border p-3">
                  <p className="text-xs text-muted-foreground">Data Refresh Status</p>
                  <div className="mt-1">
                    <StatusBadge tone="success">{draft.dataRefreshStatus}</StatusBadge>
                  </div>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={cancelDraftChanges}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    saveSection("Data Refresh Settings", "Updated demo data refresh preferences")
                  }
                >
                  <Database aria-hidden="true" />
                  Save Refresh Schedule
                </Button>
              </div>
            </SectionCard>
          ) : null}
        </TabsContent>

        {/* TAB 2: NOTIFICATIONS */}
        <TabsContent value="notifications" className="space-y-6">
          {matchesSearch("notification pwa push sms game day alerts balance stone rank") ? (
            <SectionCard
              title="Notification settings (Demo Configuration)"
              description="Configure simulated PWA Push and SMS channel preferences. No real notifications are sent."
            >
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full min-w-[460px] text-sm">
                  <thead>
                    <tr className="border-b bg-muted/60">
                      <th
                        scope="col"
                        className="h-10 px-4 text-left text-xs font-semibold text-muted-foreground"
                      >
                        Notification Type
                      </th>
                      <th
                        scope="col"
                        className="h-10 px-4 text-center text-xs font-semibold text-muted-foreground"
                      >
                        PWA Push
                      </th>
                      <th
                        scope="col"
                        className="h-10 px-4 text-center text-xs font-semibold text-muted-foreground"
                      >
                        SMS
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {SETTINGS_NOTIFICATION_TOPICS.map((topic) => (
                      <tr key={topic} className="border-b last:border-b-0">
                        <td className="px-4 py-3 font-medium">{topic}</td>
                        <td className="px-4 py-3 text-center">
                          <Switch
                            checked={draft.notifications[topic].pwaPush}
                            onCheckedChange={() => toggleNotification(topic, "pwaPush")}
                            aria-label={`${topic} PWA Push`}
                          />
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Switch
                            checked={draft.notifications[topic].sms}
                            onCheckedChange={() => toggleNotification(topic, "sms")}
                            aria-label={`${topic} SMS`}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={cancelDraftChanges}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    saveSection("Notification Settings", "Updated demo notification preferences")
                  }
                >
                  <Bell aria-hidden="true" />
                  Save Notification Preferences
                </Button>
              </div>
            </SectionCard>
          ) : null}
        </TabsContent>

        {/* TAB 3: ADMIN PROFILE & ROLES/PERMISSIONS */}
        <TabsContent value="access" className="space-y-6">
          {matchesSearch("admin profile avatar name email mobile role") ? (
            <SectionCard
              title="Admin profile settings"
              description="Edit mock administrator profile details shown in the dashboard header."
            >
              <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-foreground text-base font-bold text-background">
                    {draft.adminName
                      .split(" ")
                      .map((part) => part.charAt(0).toUpperCase())
                      .slice(0, 2)
                      .join("") || "HO"}
                  </span>
                  <div className="sm:hidden">
                    <p className="font-semibold">{draft.adminName}</p>
                    <p className="text-xs text-muted-foreground">{draft.adminRole}</p>
                  </div>
                </div>
                <div className="grid flex-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="prof-name">Administrator Name</Label>
                    <Input
                      id="prof-name"
                      value={draft.adminName}
                      onChange={(e) => setDraft({ ...draft, adminName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="prof-email">Email Address</Label>
                    <Input
                      id="prof-email"
                      type="email"
                      value={draft.adminEmail}
                      onChange={(e) => setDraft({ ...draft, adminEmail: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="prof-mobile">Mobile Number</Label>
                    <Input
                      id="prof-mobile"
                      value={draft.adminMobile}
                      onChange={(e) => setDraft({ ...draft, adminMobile: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="prof-role">Administrator Role</Label>
                    <Input
                      id="prof-role"
                      value={draft.adminRole}
                      readOnly
                      className="bg-muted/40"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={cancelDraftChanges}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => saveSection("Admin Profile", "Updated mock administrator profile")}
                >
                  <UserCog aria-hidden="true" />
                  Save Profile
                </Button>
              </div>
            </SectionCard>
          ) : null}

          {matchesSearch("roles permissions matrix ho admin asm rssm bda cso cse") ? (
            <SectionCard
              title="User roles & permissions (Demo Configuration)"
              description="Privileged administrative permissions are locked for field roles so lower-level roles cannot be granted elevated access."
            >
              <div className="overflow-x-auto rounded-lg border [&::-webkit-scrollbar]:h-2">
                <table className="w-full min-w-[700px] text-sm">
                  <thead>
                    <tr className="border-b bg-muted/60">
                      <th
                        scope="col"
                        className="h-10 px-4 text-left text-xs font-semibold text-muted-foreground"
                      >
                        Permission
                      </th>
                      {PERMISSION_ROLES.map((role) => (
                        <th
                          key={role}
                          scope="col"
                          className="h-10 px-3 text-center text-xs font-semibold text-muted-foreground"
                        >
                          {role}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {PERMISSION_KEYS.map((perm) => (
                      <tr key={perm} className="border-b last:border-b-0">
                        <td className="px-4 py-3 font-medium whitespace-nowrap">{perm}</td>
                        {PERMISSION_ROLES.map((role) => {
                          const locked = isPermissionLocked(role, perm);
                          const checked = draft.rolePermissions[role][perm];
                          return (
                            <td key={role} className="px-3 py-3 text-center">
                              <div className="inline-flex items-center justify-center gap-1">
                                <Switch
                                  checked={checked}
                                  disabled={locked}
                                  onCheckedChange={() => togglePermission(role, perm)}
                                  aria-label={`${role} ${perm}`}
                                />
                                {locked ? (
                                  <Lock
                                    className="size-3 text-muted-foreground"
                                    aria-hidden="true"
                                  />
                                ) : null}
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-5 flex flex-wrap justify-end gap-2 border-t pt-4">
                <Button type="button" variant="outline" onClick={cancelDraftChanges}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() =>
                    saveSection("Role Permissions", "Updated demo role permission matrix")
                  }
                >
                  <ShieldAlert aria-hidden="true" />
                  Save Permissions
                </Button>
              </div>
            </SectionCard>
          ) : null}
        </TabsContent>

        {/* TAB 4: AUDIT & SYSTEM INFORMATION */}
        <TabsContent value="audit" className="space-y-6">
          <SectionCard
            title="System information"
            description="Current prototype environment and configuration metadata."
          >
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Current Environment</dt>
                <dd className="mt-1 text-sm font-semibold">{settings.environmentLabel}</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Application Version</dt>
                <dd className="mt-1 font-mono text-sm font-semibold">{settings.appVersion}</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">System Status</dt>
                <dd className="mt-1">
                  <StatusBadge tone="success">{settings.systemStatus}</StatusBadge>
                </dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Last Configuration Update</dt>
                <dd className="mt-1 text-sm font-semibold">{settings.lastConfigUpdate}</dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard
            title="Recent administrator activities (Mock Data)"
            description="Illustrative session activity log — not connected to backend security monitoring."
          >
            <ul className="divide-y rounded-lg border">
              {settings.auditLog.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <History className="size-3.5 text-muted-foreground" aria-hidden="true" />
                      <span className="font-semibold">{item.action}</span>
                      <StatusBadge tone="neutral" dot={false}>
                        {item.section}
                      </StatusBadge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {item.id} · By {item.actor}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">{item.timestamp}</span>
                </li>
              ))}
            </ul>
          </SectionCard>
        </TabsContent>
      </Tabs>

      {/* Scoop Value Confirmation Dialog */}
      <AlertDialog open={scoopRateConfirmOpen} onOpenChange={setScoopRateConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Update Scoop value?</AlertDialogTitle>
            <AlertDialogDescription>
              Change the programme Scoop conversion from{" "}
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

      {/* Create Season Dialog */}
      <Dialog open={createSeasonOpen} onOpenChange={setCreateSeasonOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Season</DialogTitle>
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
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {MONTH_NAMES.map((mName, idx) => {
                  const key = `${newSeasonYear}-${String(idx + 1).padStart(2, "0")}`;
                  const checked = newSeasonMonths.includes(key);
                  return (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-accent"
                    >
                      <Checkbox
                        checked={checked}
                        onCheckedChange={() => toggleNewSeasonMonth(key)}
                      />
                      <span>
                        {mName} {newSeasonYear}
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
            <Button type="button" variant="outline" onClick={() => setCreateSeasonOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleCreateSeason}>
              Create Season
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Season Confirmation Dialog */}
      <AlertDialog open={seasonConfirmOpen} onOpenChange={setSeasonConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Save season settings?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to update the season configuration ({draft.seasonName})?
              Existing Scoop balances and historical records will not be reset.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setSeasonConfirmOpen(false);
                if (parsedSeasonPlan !== null && parsedSeasonPlan > 0) {
                  saveSection(
                    "Season Settings",
                    `Updated season configuration (${draft.seasonName})`,
                    {
                      ...draft,
                      seasonPlan: parsedSeasonPlan,
                    },
                  );
                }
              }}
            >
              Confirm Changes
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Demo Settings Confirmation Dialog */}
      <AlertDialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demo settings?</AlertDialogTitle>
            <AlertDialogDescription>
              This will restore all Settings tabs (general, season, refresh schedule, notifications,
              thresholds, profile, and permissions) back to their initial demo defaults.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmReset}>Reset Settings</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
