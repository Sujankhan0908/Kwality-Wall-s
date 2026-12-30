import {
  CalendarClock,
  CheckCircle2,
  Copy,
  Eye,
  FileEdit,
  Megaphone,
  MoreHorizontal,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatNumber, percent } from "@/lib/format";
import {
  BROADCAST_AUDIENCES,
  BROADCAST_CATEGORIES,
  BROADCAST_CHANNELS,
  type Broadcast,
  type BroadcastAudience,
  type BroadcastCategory,
  type BroadcastChannel,
  type BroadcastStatus,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";

const title = "Broadcasts";
const subtitle = "Manage employee communications, contest updates, and campaign announcements.";

const statusTone: Record<BroadcastStatus, Tone> = {
  Published: "success",
  Scheduled: "info",
  Draft: "neutral",
  Cancelled: "danger",
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function nowDateTimeLabel(): string {
  const now = new Date();
  const date = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 5);
  return `${date} ${time}`;
}

function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function generateBroadcastId(existing: Broadcast[]): string {
  const maxNum = existing.reduce((max, item) => {
    const match = /^BR-(\d+)$/i.exec(item.id.trim());
    const num = match ? Number(match[1]) : 0;
    return num > max ? num : max;
  }, 200);
  return `BR-${maxNum + 1}`;
}

function estimateMockReach(
  audience: BroadcastAudience,
  regionName: string | null,
  totalProgrammeUsers: number,
): number {
  if (audience === "All Employees") return totalProgrammeUsers;
  if (audience === "Select Region") return regionName ? 812 : totalProgrammeUsers;
  if (audience === "CSO / SE / CSE") return 2410;
  if (audience === "RSSM") return 1320;
  return 840;
}

interface BroadcastDraft {
  mode: "create" | "edit";
  editingId: string | null;
  title: string;
  message: string;
  bannerUrl: string;
  category: BroadcastCategory;
  audience: BroadcastAudience;
  audienceRegion: string;
  channels: BroadcastChannel[];
  scheduledDate: string;
  scheduledTime: string;
}

export function BroadcastsPage() {
  const { broadcasts, setBroadcasts, regions, settings } = useStore();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [audienceFilter, setAudienceFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  // Details Sheet
  const [detailId, setDetailId] = useState<string | null>(null);

  // Create / Edit Dialog
  const [draft, setDraft] = useState<BroadcastDraft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  // Confirmations
  const [publishConfirmTarget, setPublishConfirmTarget] = useState<{
    source: "table" | "draft";
    broadcast?: Broadcast;
  } | null>(null);
  const [deleteConfirmBroadcast, setDeleteConfirmBroadcast] = useState<Broadcast | null>(null);

  const totalProgrammeUsers = useMemo(
    () => regions.reduce((sum, r) => sum + r.users, 0),
    [regions],
  );

  // Derived KPIs
  const totalBroadcasts = broadcasts.length;
  const publishedCount = broadcasts.filter((b) => b.status === "Published").length;
  const scheduledCount = broadcasts.filter((b) => b.status === "Scheduled").length;
  const draftCount = broadcasts.filter((b) => b.status === "Draft").length;

  const filteredBroadcasts = useMemo(() => {
    return broadcasts.filter((b) => {
      if (statusFilter !== "all" && b.status !== statusFilter) return false;
      if (categoryFilter !== "all" && b.category !== categoryFilter) return false;
      if (audienceFilter !== "all" && b.audience !== audienceFilter) return false;
      if (dateFilter) {
        const matchesCreated = b.createdDate === dateFilter;
        const matchesScheduled = b.scheduledDate?.startsWith(dateFilter) ?? false;
        if (!matchesCreated && !matchesScheduled) return false;
      }
      return true;
    });
  }, [broadcasts, statusFilter, categoryFilter, audienceFilter, dateFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    categoryFilter !== "all" ||
    audienceFilter !== "all" ||
    dateFilter !== "";

  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setAudienceFilter("all");
    setDateFilter("");
  };

  const detailBroadcast = broadcasts.find((b) => b.id === detailId) ?? null;

  const openCreateDialog = () => {
    setDraftError(null);
    setShowPreview(false);
    setDraft({
      mode: "create",
      editingId: null,
      title: "",
      message: "",
      bannerUrl: "",
      category: "Game Day Alerts",
      audience: "All Employees",
      audienceRegion: regions[0]?.name ?? "West",
      channels: ["PWA Push"],
      scheduledDate: todayIso(),
      scheduledTime: "10:45",
    });
  };

  const openEditDraftDialog = (b: Broadcast) => {
    if (b.status === "Published") {
      toast.info(
        "Published broadcasts cannot be edited as drafts. Duplicate it to create a new draft.",
      );
      return;
    }
    const [schedDate = todayIso(), schedTime = "10:45"] = (b.scheduledDate ?? "").split(" ");
    setDraftError(null);
    setShowPreview(false);
    setDraft({
      mode: "edit",
      editingId: b.id,
      title: b.title,
      message: b.message,
      bannerUrl: b.bannerUrl,
      category: b.category,
      audience: b.audience,
      audienceRegion: b.audienceRegion ?? regions[0]?.name ?? "West",
      channels: [...b.channels],
      scheduledDate: schedDate,
      scheduledTime: schedTime,
    });
  };

  const toggleDraftChannel = (channel: BroadcastChannel) => {
    if (!draft) return;
    const exists = draft.channels.includes(channel);
    const next = exists
      ? draft.channels.filter((c) => c !== channel)
      : [...draft.channels, channel];
    setDraft({ ...draft, channels: next });
    setDraftError(null);
  };

  const validateDraft = (requireSchedule: boolean): string | null => {
    if (!draft) return "No draft active.";
    if (draft.title.trim().length < 3)
      return "Broadcast title is required (at least 3 characters).";
    if (draft.message.trim().length < 5) return "Description / message is required.";
    if (draft.channels.length === 0)
      return "Select at least one notification channel (PWA Push or SMS).";
    if (draft.audience === "Select Region" && !draft.audienceRegion)
      return "Select a target region.";
    if (requireSchedule && (!draft.scheduledDate || !draft.scheduledTime)) {
      return "Select both schedule date and time.";
    }
    return null;
  };

  const commitDraft = (targetStatus: "Draft" | "Scheduled" | "Published") => {
    if (!draft) return;
    const error = validateDraft(targetStatus === "Scheduled");
    if (error) {
      setDraftError(error);
      return;
    }

    const regionVal = draft.audience === "Select Region" ? draft.audienceRegion : null;
    const reach = estimateMockReach(draft.audience, regionVal, totalProgrammeUsers);
    const delivered = targetStatus === "Published" ? Math.round(reach * 0.98) : 0;
    const opened = targetStatus === "Published" ? Math.round(reach * 0.74) : 0;
    const schedLabel =
      targetStatus === "Scheduled"
        ? `${draft.scheduledDate} ${draft.scheduledTime}`
        : targetStatus === "Published"
          ? nowDateTimeLabel()
          : null;

    if (draft.mode === "edit" && draft.editingId) {
      setBroadcasts((prev) =>
        prev.map((b) =>
          b.id === draft.editingId
            ? {
                ...b,
                title: draft.title.trim(),
                message: draft.message.trim(),
                bannerUrl: draft.bannerUrl.trim(),
                category: draft.category,
                audience: draft.audience,
                audienceRegion: regionVal,
                channels: draft.channels,
                status: targetStatus,
                scheduledDate: schedLabel,
                reach,
                delivered,
                opened,
              }
            : b,
        ),
      );
    } else {
      const created: Broadcast = {
        id: generateBroadcastId(broadcasts),
        title: draft.title.trim(),
        message: draft.message.trim(),
        bannerUrl: draft.bannerUrl.trim(),
        category: draft.category,
        audience: draft.audience,
        audienceRegion: regionVal,
        channels: draft.channels,
        status: targetStatus,
        createdBy: settings.adminName,
        createdDate: todayIso(),
        scheduledDate: schedLabel,
        reach,
        delivered,
        opened,
      };
      setBroadcasts((prev) => [created, ...prev]);
    }

    if (targetStatus === "Draft") toast.success("Broadcast saved as draft (demo).");
    if (targetStatus === "Scheduled") toast.success("Broadcast scheduled (demo simulation).");
    if (targetStatus === "Published")
      toast.success("Broadcast published in demo mode (no real notifications sent).");

    setDraft(null);
    setDraftError(null);
  };

  const handleDuplicate = (b: Broadcast) => {
    const copy: Broadcast = {
      ...b,
      id: generateBroadcastId(broadcasts),
      title: `${b.title} (Copy)`,
      status: "Draft",
      createdBy: settings.adminName,
      createdDate: todayIso(),
      scheduledDate: null,
      delivered: 0,
      opened: 0,
    };
    setBroadcasts((prev) => [copy, ...prev]);
    toast.success(`Duplicated "${b.title}" as a new draft.`);
  };

  const handleConfirmPublish = () => {
    if (!publishConfirmTarget) return;
    if (publishConfirmTarget.source === "draft") {
      commitDraft("Published");
    } else if (publishConfirmTarget.broadcast) {
      const target = publishConfirmTarget.broadcast;
      const delivered = Math.round(target.reach * 0.98);
      const opened = Math.round(target.reach * 0.74);
      setBroadcasts((prev) =>
        prev.map((b) =>
          b.id === target.id
            ? {
                ...b,
                status: "Published",
                scheduledDate: nowDateTimeLabel(),
                delivered,
                opened,
              }
            : b,
        ),
      );
      toast.success(`"${target.title}" published in demo mode (no real notifications sent).`);
    }
    setPublishConfirmTarget(null);
  };

  const handleConfirmDeleteDraft = () => {
    if (!deleteConfirmBroadcast) return;
    if (deleteConfirmBroadcast.status === "Published") {
      toast.error("Published broadcasts cannot be deleted.");
      setDeleteConfirmBroadcast(null);
      return;
    }
    setBroadcasts((prev) => prev.filter((b) => b.id !== deleteConfirmBroadcast.id));
    if (detailId === deleteConfirmBroadcast.id) setDetailId(null);
    toast.success(`"${deleteConfirmBroadcast.title}" deleted.`);
    setDeleteConfirmBroadcast(null);
  };

  const audienceDisplay = (b: Broadcast) =>
    b.audience === "Select Region" && b.audienceRegion ? `${b.audienceRegion} Region` : b.audience;

  const columns: Column<Broadcast>[] = [
    {
      key: "title",
      header: "Broadcast Title",
      sortValue: (b) => b.title,
      className: "min-w-[240px]",
      cell: (b) => (
        <div>
          <p className="font-semibold">{b.title}</p>
          <p className="truncate text-xs text-muted-foreground max-w-[280px]">{b.message}</p>
        </div>
      ),
    },
    {
      key: "category",
      header: "Campaign / Category",
      sortValue: (b) => b.category,
      className: "whitespace-nowrap",
      cell: (b) => (
        <StatusBadge tone="info" dot={false}>
          {b.category}
        </StatusBadge>
      ),
    },
    {
      key: "audience",
      header: "Target Audience",
      sortValue: (b) => audienceDisplay(b),
      className: "whitespace-nowrap",
      cell: (b) => audienceDisplay(b),
    },
    {
      key: "channels",
      header: "Notification Channel",
      sortValue: (b) => b.channels.join(", "),
      className: "whitespace-nowrap",
      cell: (b) => (
        <div className="flex flex-wrap gap-1">
          {b.channels.map((ch) => (
            <StatusBadge key={ch} tone="neutral" dot={false}>
              {ch}
            </StatusBadge>
          ))}
        </div>
      ),
    },
    {
      key: "createdDate",
      header: "Created Date",
      sortValue: (b) => b.createdDate,
      className: "whitespace-nowrap text-muted-foreground",
      cell: (b) => formatDisplayDate(b.createdDate),
    },
    {
      key: "scheduledDate",
      header: "Scheduled Date",
      sortValue: (b) => b.scheduledDate ?? "",
      className: "whitespace-nowrap text-muted-foreground",
      cell: (b) => b.scheduledDate ?? "Not scheduled",
    },
    {
      key: "status",
      header: "Status",
      sortValue: (b) => b.status,
      className: "whitespace-nowrap",
      cell: (b) => <StatusBadge tone={statusTone[b.status]}>{b.status}</StatusBadge>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      cell: (b) => (
        <div onClick={(event) => event.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Actions for ${b.title}`}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setDetailId(b.id)}>
                <Eye aria-hidden="true" />
                View Details
              </DropdownMenuItem>
              {b.status === "Draft" || b.status === "Scheduled" ? (
                <DropdownMenuItem onSelect={() => openEditDraftDialog(b)}>
                  <Pencil aria-hidden="true" />
                  Edit Draft
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem onSelect={() => handleDuplicate(b)}>
                <Copy aria-hidden="true" />
                Duplicate
              </DropdownMenuItem>
              {b.status === "Draft" || b.status === "Scheduled" ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={() => setPublishConfirmTarget({ source: "table", broadcast: b })}
                  >
                    <Send aria-hidden="true" />
                    Publish Now
                  </DropdownMenuItem>
                </>
              ) : null}
              {b.status !== "Published" ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-primary focus:text-primary"
                    onSelect={() => setDeleteConfirmBroadcast(b)}
                  >
                    <Trash2 aria-hidden="true" />
                    Delete Draft
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={title} description={subtitle}>
        <StatusBadge
          tone="neutral"
          dot={false}
          className="border border-dashed bg-card px-2.5 py-1"
        >
          Demo mode · Simulated channels
        </StatusBadge>
        <Button onClick={() => openCreateDialog()} className="w-full sm:w-auto">
          <Plus aria-hidden="true" />
          Create Broadcast
        </Button>
      </PageHeader>

      <div className="mb-4 flex items-start gap-2.5 rounded-xl border bg-card px-4 py-3 text-xs text-muted-foreground shadow-card">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          <span className="font-semibold text-foreground">Simulated communication console:</span>{" "}
          PWA Push and SMS deliveries are simulated in demo mode (no real messages sent). Automated
          scheduling rules remain{" "}
          <span className="font-semibold text-warning">Pending Confirmation</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Megaphone}
          tone="neutral"
          label="Total Broadcasts"
          value={formatNumber(totalBroadcasts)}
          hint={`Across ${BROADCAST_CATEGORIES.length} official categories`}
        />
        <KpiCard
          icon={CheckCircle2}
          tone="success"
          label="Published"
          value={formatNumber(publishedCount)}
          hint={`${percent(publishedCount, totalBroadcasts)}% of broadcasts`}
        />
        <KpiCard
          icon={CalendarClock}
          tone="info"
          label="Scheduled"
          value={formatNumber(scheduledCount)}
          hint="Queued in demo schedule"
        />
        <KpiCard
          icon={FileEdit}
          tone="warning"
          label="Drafts"
          value={formatNumber(draftCount)}
          hint="Editable before publishing"
        />
      </div>

      <SectionCard
        className="mt-6 [&_.overflow-x-auto]:pb-1 [&_.overflow-x-auto]:[scrollbar-width:thin]"
        title="Broadcast management"
        description="Click any row to view full message details and simulated delivery stats."
      >
        <DataTable
          data={filteredBroadcasts}
          columns={columns}
          rowKey={(b) => b.id}
          searchText={(b) => `${b.id} ${b.title} ${b.message} ${b.category}`}
          searchPlaceholder="Search broadcasts"
          query={searchQuery}
          onQueryChange={setSearchQuery}
          onRowClick={(b) => setDetailId(b.id)}
          initialSort={{ key: "createdDate", dir: "desc" }}
          exportName="scoop-club-broadcasts-demo"
          emptyMessage="No broadcasts match your current search or filters."
          toolbar={
            <>
              <FilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "Published", label: "Published" },
                  { value: "Scheduled", label: "Scheduled" },
                  { value: "Draft", label: "Draft" },
                  { value: "Cancelled", label: "Cancelled" },
                ]}
                className="w-full sm:w-[150px]"
              />
              <FilterSelect
                label="Category"
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: "all", label: "All categories" },
                  ...BROADCAST_CATEGORIES.map((c) => ({ value: c, label: c })),
                ]}
                className="w-full sm:w-[210px]"
              />
              <FilterSelect
                label="Audience"
                value={audienceFilter}
                onChange={setAudienceFilter}
                options={[
                  { value: "all", label: "All audiences" },
                  ...BROADCAST_AUDIENCES.map((a) => ({ value: a, label: a })),
                ]}
                className="w-full sm:w-[165px]"
              />
              <Input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                aria-label="Filter by date"
                className="h-9 w-full bg-card sm:w-[145px]"
              />
              {hasActiveFilters ? (
                <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                  Clear filters
                </Button>
              ) : null}
            </>
          }
        />
      </SectionCard>

      {/* Create / Edit Broadcast Dialog */}
      <Dialog open={Boolean(draft)} onOpenChange={(open) => (open ? undefined : setDraft(null))}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {draft?.mode === "edit" ? "Edit Broadcast Draft" : "Create Broadcast"}
            </DialogTitle>
            <DialogDescription>
              Demo mode: PWA Push and SMS channels are simulated. No real notifications are sent.
            </DialogDescription>
          </DialogHeader>

          {draft ? (
            <div className="space-y-4">
              <div className="flex items-center justify-end">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowPreview((v) => !v)}
                >
                  <Eye aria-hidden="true" />
                  {showPreview ? "Back to Editor" : "Preview Message"}
                </Button>
              </div>

              {showPreview ? (
                <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge tone="info" dot={false}>
                      {draft.category}
                    </StatusBadge>
                    <span className="text-xs text-muted-foreground">
                      Preview · {draft.channels.join(" + ") || "No channel selected"}
                    </span>
                  </div>
                  {draft.bannerUrl.trim() ? (
                    <img
                      src={draft.bannerUrl.trim()}
                      alt="Broadcast banner preview"
                      className="max-h-40 w-full rounded-lg border object-cover"
                    />
                  ) : null}
                  <div className="rounded-lg border bg-card p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      SCOOP CLUB
                    </p>
                    <p className="mt-1 text-base font-bold">
                      {draft.title.trim() || "Untitled broadcast"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {draft.message.trim() || "Message body will appear here."}
                    </p>
                    <p className="mt-3 text-xs text-muted-foreground">
                      Audience:{" "}
                      {draft.audience === "Select Region"
                        ? `${draft.audienceRegion} Region`
                        : draft.audience}{" "}
                      · Simulated reach: ~
                      {formatNumber(
                        estimateMockReach(
                          draft.audience,
                          draft.audience === "Select Region" ? draft.audienceRegion : null,
                          totalProgrammeUsers,
                        ),
                      )}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="br-title">Broadcast Title</Label>
                    <Input
                      id="br-title"
                      maxLength={120}
                      value={draft.title}
                      onChange={(e) => {
                        setDraft({ ...draft, title: e.target.value });
                        setDraftError(null);
                      }}
                      placeholder="e.g. New Rewards Added to Catalogue"
                    />
                  </div>

                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="br-msg">Description / Message</Label>
                    <Textarea
                      id="br-msg"
                      rows={3}
                      maxLength={500}
                      value={draft.message}
                      onChange={(e) => {
                        setDraft({ ...draft, message: e.target.value });
                        setDraftError(null);
                      }}
                      placeholder="Write the announcement message for Scoop Club members"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="br-category">Category</Label>
                    <Select
                      value={draft.category}
                      onValueChange={(value) =>
                        setDraft({ ...draft, category: value as BroadcastCategory })
                      }
                    >
                      <SelectTrigger id="br-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BROADCAST_CATEGORIES.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="br-audience">Target Audience</Label>
                    <Select
                      value={draft.audience}
                      onValueChange={(value) =>
                        setDraft({ ...draft, audience: value as BroadcastAudience })
                      }
                    >
                      <SelectTrigger id="br-audience">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BROADCAST_AUDIENCES.map((aud) => (
                          <SelectItem key={aud} value={aud}>
                            {aud}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {draft.audience === "Select Region" ? (
                    <div className="space-y-2 sm:col-span-2">
                      <Label htmlFor="br-region">Select Region</Label>
                      <Select
                        value={draft.audienceRegion}
                        onValueChange={(value) => setDraft({ ...draft, audienceRegion: value })}
                      >
                        <SelectTrigger id="br-region">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {regions.map((r) => (
                            <SelectItem key={r.id} value={r.name}>
                              {r.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ) : null}

                  <div className="space-y-2">
                    <Label>Notification Channels (Simulated)</Label>
                    <div className="flex flex-wrap gap-4 rounded-lg border p-2.5">
                      {BROADCAST_CHANNELS.map((ch) => (
                        <label key={ch} className="flex cursor-pointer items-center gap-2 text-sm">
                          <Checkbox
                            checked={draft.channels.includes(ch)}
                            onCheckedChange={() => toggleDraftChannel(ch)}
                          />
                          <span>{ch}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="br-banner">Banner Image URL (optional)</Label>
                    <Input
                      id="br-banner"
                      value={draft.bannerUrl}
                      onChange={(e) => setDraft({ ...draft, bannerUrl: e.target.value })}
                      placeholder="Optional banner image URL"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="br-sched-date">Schedule Date</Label>
                    <Input
                      id="br-sched-date"
                      type="date"
                      value={draft.scheduledDate}
                      onChange={(e) => setDraft({ ...draft, scheduledDate: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="br-sched-time">Schedule Time</Label>
                    <Input
                      id="br-sched-time"
                      type="time"
                      value={draft.scheduledTime}
                      onChange={(e) => setDraft({ ...draft, scheduledTime: e.target.value })}
                    />
                  </div>
                </div>
              )}

              {draftError ? (
                <p
                  className="rounded-lg bg-primary-soft p-3 text-xs font-medium text-primary"
                  role="alert"
                >
                  {draftError}
                </p>
              ) : null}
            </div>
          ) : null}

          <DialogFooter className="flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button type="button" variant="outline" onClick={() => commitDraft("Draft")}>
              Save as Draft
            </Button>
            <Button type="button" variant="secondary" onClick={() => commitDraft("Scheduled")}>
              <CalendarClock aria-hidden="true" />
              Schedule Broadcast
            </Button>
            <Button
              type="button"
              onClick={() => {
                const err = validateDraft(false);
                if (err) {
                  setDraftError(err);
                  return;
                }
                setPublishConfirmTarget({ source: "draft" });
              }}
            >
              <Send aria-hidden="true" />
              Publish Now
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Broadcast Details Dialog */}
      <Dialog
        open={Boolean(detailBroadcast)}
        onOpenChange={(open) => (open ? undefined : setDetailId(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          {detailBroadcast ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle className="leading-snug">{detailBroadcast.title}</DialogTitle>
                  <StatusBadge tone={statusTone[detailBroadcast.status]}>
                    {detailBroadcast.status}
                  </StatusBadge>
                </div>
                <DialogDescription>
                  {detailBroadcast.id} · {detailBroadcast.category}
                </DialogDescription>
              </DialogHeader>

              {detailBroadcast.bannerUrl ? (
                <img
                  src={detailBroadcast.bannerUrl}
                  alt="Broadcast banner"
                  className="mt-4 max-h-40 w-full rounded-lg border object-cover"
                />
              ) : null}

              <div className="mt-4 rounded-lg border bg-muted/20 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Full Message
                </p>
                <p className="mt-1.5 text-sm leading-relaxed">{detailBroadcast.message}</p>
              </div>

              <dl className="mt-4 space-y-2.5 rounded-lg border p-4 text-sm">
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Target Audience</dt>
                  <dd className="font-medium">{audienceDisplay(detailBroadcast)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Channels</dt>
                  <dd className="font-medium">{detailBroadcast.channels.join(", ")}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Created By</dt>
                  <dd>{detailBroadcast.createdBy}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Scheduled Date/Time</dt>
                  <dd>{detailBroadcast.scheduledDate ?? "Not scheduled"}</dd>
                </div>
              </dl>

              <div className="mt-4 rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Simulated Delivery Summary</h3>
                  <StatusBadge tone="neutral" dot={false}>
                    Mock / Demo Data
                  </StatusBadge>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-lg border p-2.5">
                    <dd className="text-base font-bold tabular-nums">
                      {formatNumber(detailBroadcast.reach)}
                    </dd>
                    <dt className="text-[11px] text-muted-foreground">Target Reach</dt>
                  </div>
                  <div className="rounded-lg border p-2.5">
                    <dd className="text-base font-bold tabular-nums">
                      {formatNumber(detailBroadcast.delivered)}
                    </dd>
                    <dt className="text-[11px] text-muted-foreground">Simulated Delivered</dt>
                  </div>
                  <div className="rounded-lg border p-2.5">
                    <dd className="text-base font-bold tabular-nums">
                      {formatNumber(detailBroadcast.opened)}
                    </dd>
                    <dt className="text-[11px] text-muted-foreground">
                      Opened ({percent(detailBroadcast.opened, detailBroadcast.delivered)}%)
                    </dt>
                  </div>
                </dl>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Publish Confirmation */}
      <AlertDialog
        open={Boolean(publishConfirmTarget)}
        onOpenChange={(open) => (open ? undefined : setPublishConfirmTarget(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Publish broadcast in demo mode?</AlertDialogTitle>
            <AlertDialogDescription>
              This will mark the broadcast as Published with simulated delivery metrics. No real PWA
              Push or SMS messages will be sent.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmPublish}>Confirm Publish</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Draft Confirmation */}
      <AlertDialog
        open={Boolean(deleteConfirmBroadcast)}
        onOpenChange={(open) => (open ? undefined : setDeleteConfirmBroadcast(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete broadcast?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteConfirmBroadcast?.title}"? This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={handleConfirmDeleteDraft}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
