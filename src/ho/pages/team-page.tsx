import {
  CheckCircle2,
  Coins,
  Download,
  FileSpreadsheet,
  MoreHorizontal,
  Pencil,
  Star,
  Upload,
  UserCheck,
  UserPlus,
  UserX,
  Users,
  X,
} from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { toast } from "sonner";

import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import {
  achievementTone,
  StatusBadge,
  toneTextClass,
  type Tone,
} from "@/shared/components/status-badge";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadCsv } from "@/lib/export";
import { formatDisplayDate, formatNumber, percent, scoopsToRupees } from "@/lib/format";
import {
  computePeriodOverview,
  formatMonthShortLabel,
  getDirectSubordinates,
  getUserRollup,
} from "@/lib/metrics";
import {
  ROLES,
  TRACKED_MONTH_KEYS,
  type Role,
  type TeamUser,
  type TrackedMonthKey,
  type UserStatus,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import {
  applyParsedUpload,
  downloadUploadTemplate,
  parseUploadBuffer,
  type UploadParseResult,
} from "@/lib/upload-parser";
import { cn } from "@/lib/utils";

const statusTone: Record<UserStatus, Tone> = {
  Active: "success",
  Pending: "warning",
  Inactive: "neutral",
};

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".csv", ".xlsx", ".xls"] as const;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateUploadFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return "Unsupported file format. Please upload a .csv, .xlsx, or .xls file.";
  }
  if (file.size <= 0) {
    return "The selected file is empty. Please choose a valid data file.";
  }
  if (file.size > MAX_FILE_BYTES) {
    return "File exceeds the 25 MB size limit. Please split the file and try again.";
  }
  return null;
}

function formatNowLabel(): string {
  const now = new Date();
  const weekday = now.toLocaleDateString("en-IN", { weekday: "short" });
  const datePart = formatDisplayDate(now.toISOString().slice(0, 10));
  const time = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${weekday}, ${datePart}, ${time}`;
}

interface Draft {
  id: string;
  name: string;
  empCode: string;
  role: Role;
  region: string;
  asm: string;
  mobile: string;
}

export interface TeamSearch {
  q?: string | undefined;
  role?: string | undefined;
  region?: string | undefined;
  asm?: string | undefined;
  status?: string | undefined;
  period?: string | undefined;
}

export function TeamPage({
  search,
  onSearchChange,
  onReplaceSearch,
}: {
  search: TeamSearch;
  onSearchChange: (updater: (prev: TeamSearch) => TeamSearch) => void;
  onReplaceSearch: (next: TeamSearch) => void;
}) {
  const {
    users,
    setUsers,
    regions,
    ledger,
    setLedger,
    monthlyData,
    setMonthlyData,
    setUploads,
    seasons,
    settings,
    setSettings,
  } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [detailUserId, setDetailUserId] = useState<string | null>(null);
  const [statusConfirm, setStatusConfirm] = useState<{
    user: TeamUser;
    nextStatus: UserStatus;
  } | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadStep, setUploadStep] = useState<1 | 2 | 3>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parseResult, setParseResult] = useState<UploadParseResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    added: number;
    updated: number;
    skipped: number;
    fileName: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const role = search.role ?? "all";
  const region = search.region ?? "all";
  const asmFilter = search.asm ?? "all";
  const status = search.status ?? "all";

  const { periodOptions, selectedOption, activeSeason } = computePeriodOverview({
    regions,
    users,
    ledger,
    seasons,
    periodValue: search.period,
  });

  const periodFilter = selectedOption?.value ?? "";
  const periodLabel = selectedOption?.label ?? activeSeason?.name ?? "Season";
  const periodSlug = periodFilter.replace(/[:\s]+/g, "-").toLowerCase();
  const selectedMonths = useMemo(() => selectedOption?.months ?? [], [selectedOption?.months]);

  const userByEmpCode = useMemo(() => new Map(users.map((u) => [u.empCode, u])), [users]);

  const periodTotalsByUser = useMemo(() => {
    const map = new Map<string, { placed: number; target: number }>();
    for (const u of users) {
      let placed = 0;
      let target = 0;
      for (const mk of selectedMonths) {
        const rollup = getUserRollup(u, users, mk as TrackedMonthKey);
        placed += rollup.placements;
        target += rollup.target;
      }
      map.set(u.id, { placed, target });
    }
    return map;
  }, [users, selectedMonths]);

  const filtered = users.filter(
    (user) =>
      (role === "all" || user.role === role) &&
      (region === "all" || user.region === region) &&
      (asmFilter === "all" || user.asm === asmFilter) &&
      (status === "all" || user.status === status),
  );

  const setFilter = (key: "q" | "role" | "region" | "asm" | "status" | "period", value: string) =>
    onSearchChange((prev) => ({ ...prev, [key]: value }));

  const setStatus = (user: TeamUser, next: UserStatus) => {
    setUsers((prev) =>
      prev.map((item) => (item.id === user.id ? { ...item, status: next } : item)),
    );
    toast.success(`${user.name} is now ${next.toLowerCase()}`);
  };

  const asmUsers = users.filter((user) => user.role === "ASM");
  const regionAsms = (regionName: string) => asmUsers.filter((asm) => asm.region === regionName);

  const saveDraft = () => {
    if (!draft) return;
    const name = draft.name.trim();
    const empCode = draft.empCode.trim().toUpperCase();
    if (name.length < 2 || empCode.length < 3) {
      toast.error("Enter a name and an employee code.");
      return;
    }
    if (users.some((user) => user.empCode === empCode && user.id !== draft.id)) {
      toast.error("That employee code is already in use.");
      return;
    }
    const manager = asmUsers.find((asm) => asm.name === draft.asm);
    const needsAsm = draft.role !== "ASM" && draft.role !== "RSM" && draft.role !== "HO";
    setUsers((prev) =>
      prev.map((user) =>
        user.id === draft.id
          ? {
              ...user,
              name,
              empCode,
              role: draft.role,
              region: draft.region,
              asm: needsAsm ? draft.asm : "—",
              territory: needsAsm ? (manager?.territory ?? user.territory) : user.territory,
              mobile: draft.mobile || user.mobile,
            }
          : user,
      ),
    );
    toast.success(`${name} updated`);
    setDraft(null);
  };

  const resetUploadDialog = () => {
    setUploadStep(1);
    setSelectedFile(null);
    setParseResult(null);
    setFileError(null);
    setIsDragging(false);
    setImportSummary(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleOpenUpload = () => {
    resetUploadDialog();
    setUploadOpen(true);
  };

  const handleSelectFile = async (file: File | null) => {
    if (!file) return;
    const error = validateUploadFile(file);
    if (error) {
      setSelectedFile(null);
      setParseResult(null);
      setFileError(error);
      if (fileInputRef.current) fileInputRef.current.value = "";
      toast.error(error);
      return;
    }
    setFileError(null);
    setSelectedFile(file);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseUploadBuffer(buffer, "Participants", users);
      setParseResult(parsed);
      if (parsed.missingColumns.length > 0) {
        setFileError(`Missing required columns: ${parsed.missingColumns.join(", ")}`);
      }
      setUploadStep(2);
    } catch {
      setParseResult(null);
      setFileError("Could not read this file. Please ensure it is a valid .xlsx, .xls, or .csv.");
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    void handleSelectFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    void handleSelectFile(file);
  };

  const downloadErrorReport = () => {
    if (!parseResult || parseResult.errors.length === 0) return;
    downloadCsv(
      `user-upload-errors-${Date.now()}`,
      ["Row", "Field", "Error", "Suggestion"],
      parseResult.errors.map((err) => [err.row, err.field, err.description, err.suggestion]),
    );
    toast.success("Error report downloaded.");
  };

  const handleConfirmImport = () => {
    if (!selectedFile || !parseResult) return;
    const stamp = formatNowLabel();
    const { nextUsers, nextLedger, nextMonthlyData, uploadRecord, addedCount, updatedCount } =
      applyParsedUpload({
        parseResult,
        fileName: selectedFile.name,
        fileSizeLabel: formatFileSize(selectedFile.size),
        uploadedBy: settings.adminName,
        dateLabel: stamp,
        users,
        ledger,
        monthlyData,
        activeSeasonMonths: activeSeason?.months,
      });

    setUsers(nextUsers);
    setLedger(nextLedger);
    setMonthlyData(nextMonthlyData);
    setUploads((prev) => [uploadRecord, ...prev]);

    const skippedCount = Math.max(0, parseResult.totalRows - parseResult.validRows.length);
    setSettings((prev) => ({
      ...prev,
      lastConfigUpdate: stamp,
      auditLog: [
        {
          id: `CFG-${105 + prev.auditLog.length}`,
          action: `Uploaded users from ${selectedFile.name}: ${addedCount} added, ${updatedCount} updated, ${parseResult.errors.length} error(s)`,
          section: "Team & Users",
          actor: prev.adminName,
          timestamp: stamp,
        },
        ...prev.auditLog,
      ].slice(0, 12),
    }));

    setImportSummary({
      added: addedCount,
      updated: updatedCount,
      skipped: skippedCount,
      fileName: selectedFile.name,
    });
    setUploadStep(3);
    toast.success(`${addedCount} added, ${updatedCount} updated, ${skippedCount} skipped`);
  };

  const columns: Column<TeamUser>[] = [
    {
      key: "name",
      header: "Employee",
      sortValue: (u) => u.name,
      cell: (u) => (
        <div className="flex items-center gap-3">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold">
            {u.name
              .split(" ")
              .map((part) => part.charAt(0))
              .slice(0, 2)
              .join("")}
          </span>
          <div>
            <p className="font-semibold">{u.name}</p>
            <p className="text-xs text-muted-foreground">
              {u.empCode} · {u.mobile}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      sortValue: (u) => u.role,
      cell: (u) => (
        <StatusBadge tone={u.role === "ASM" || u.role === "RSM" ? "info" : "neutral"} dot={false}>
          {u.role}
        </StatusBadge>
      ),
    },
    { key: "region", header: "Region", sortValue: (u) => u.region, cell: (u) => u.region },
    {
      key: "territory",
      header: "Territory",
      sortValue: (u) => u.territory,
      cell: (u) => u.territory,
    },
    {
      key: "reportsTo",
      header: "Reports to",
      sortValue: (u) => {
        const mgr = u.reportsTo && u.reportsTo !== "—" ? userByEmpCode.get(u.reportsTo) : undefined;
        return mgr ? mgr.name : u.asm;
      },
      cell: (u) => {
        const mgr = u.reportsTo && u.reportsTo !== "—" ? userByEmpCode.get(u.reportsTo) : undefined;
        if (!mgr) {
          return (
            <span className={u.asm === "—" ? "text-muted-foreground" : undefined}>{u.asm}</span>
          );
        }
        return (
          <div>
            <p className="font-medium">{mgr.name}</p>
            <p className="text-xs text-muted-foreground">{mgr.role}</p>
          </div>
        );
      },
    },
    {
      key: "achievement",
      header: `Placed / target · ${periodLabel}`,
      align: "right",
      sortValue: (u) => {
        const totals = periodTotalsByUser.get(u.id);
        return percent(totals?.placed ?? 0, totals?.target ?? 0);
      },
      exportValue: (u) => {
        const totals = periodTotalsByUser.get(u.id);
        const placed = totals?.placed ?? 0;
        const target = totals?.target ?? 0;
        return `${placed}/${target} (${percent(placed, target)}%)`;
      },
      cell: (u) => {
        const totals = periodTotalsByUser.get(u.id);
        const placed = totals?.placed ?? 0;
        const target = totals?.target ?? 0;
        const pct = percent(placed, target);
        return (
          <span>
            {formatNumber(placed)} / {formatNumber(target)}{" "}
            <span className={cn("ml-1 font-semibold", toneTextClass(achievementTone(pct)))}>
              {pct}%
            </span>
          </span>
        );
      },
    },
    {
      key: "scoops",
      header: "Scoops balance",
      align: "right",
      sortValue: (u) => u.scoops,
      cell: (u) => formatNumber(u.scoops),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (u) => u.status,
      cell: (u) => <StatusBadge tone={statusTone[u.status]}>{u.status}</StatusBadge>,
    },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (u) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="size-8"
              aria-label={`Actions for ${u.name}`}
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem
              onSelect={() =>
                setDraft({
                  id: u.id,
                  name: u.name,
                  empCode: u.empCode,
                  role: u.role,
                  region: u.region,
                  asm: u.asm === "—" ? (regionAsms(u.region)[0]?.name ?? "") : u.asm,
                  mobile: "",
                })
              }
            >
              Edit details
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {u.status === "Active" ? (
              <DropdownMenuItem
                onSelect={() => setStatusConfirm({ user: u, nextStatus: "Inactive" })}
              >
                Deactivate
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem
                onSelect={() => setStatusConfirm({ user: u, nextStatus: "Active" })}
              >
                Activate
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const asmColumns: Column<TeamUser>[] = [
    {
      key: "asm",
      header: "ASM",
      sortValue: (a) => a.name,
      cell: (a) => (
        <div>
          <p className="font-semibold">{a.name}</p>
          <p className="text-xs text-muted-foreground">{a.territory}</p>
        </div>
      ),
    },
    { key: "region", header: "Region", sortValue: (a) => a.region, cell: (a) => a.region },
    ...(["CSO / SE / CSE", "RSSM", "BDA"] as const).map<Column<TeamUser>>((r) => ({
      key: r,
      header: r === "CSO / SE / CSE" ? "CSO / SE / CSE" : `${r}s`,
      align: "right",
      sortValue: (a) => users.filter((u) => u.asm === a.name && u.role === r).length,
      cell: (a) => users.filter((u) => u.asm === a.name && u.role === r).length,
    })),
    {
      key: "team",
      header: "Team size",
      align: "right",
      sortValue: (a) => users.filter((u) => u.asm === a.name).length,
      cell: (a) => (
        <span className="font-semibold">{users.filter((u) => u.asm === a.name).length}</span>
      ),
    },
    {
      key: "achievement",
      header: `Achievement · ${periodLabel}`,
      align: "right",
      sortValue: (a) => {
        const totals = periodTotalsByUser.get(a.id);
        return percent(totals?.placed ?? 0, totals?.target ?? 0);
      },
      cell: (a) => {
        const totals = periodTotalsByUser.get(a.id);
        const value = percent(totals?.placed ?? 0, totals?.target ?? 0);
        return (
          <span className={cn("font-semibold", toneTextClass(achievementTone(value)))}>
            {value}%
          </span>
        );
      },
    },
    {
      key: "view",
      header: "",
      align: "right",
      cell: (a) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            onReplaceSearch({ q: a.name });
          }}
        >
          View team
        </Button>
      ),
    },
  ];

  const detailUser = useMemo(
    () => users.find((u) => u.id === detailUserId) ?? null,
    [users, detailUserId],
  );

  const detailManager = useMemo(() => {
    if (!detailUser) return null;
    if (detailUser.reportsTo && detailUser.reportsTo !== "—") {
      return userByEmpCode.get(detailUser.reportsTo) ?? null;
    }
    return null;
  }, [detailUser, userByEmpCode]);

  const detailSubordinates = useMemo(() => {
    if (!detailUser) return [];
    if (detailUser.role === "ASM") {
      return users.filter(
        (u) =>
          u.id !== detailUser.id &&
          (u.asm === detailUser.name || u.reportsTo === detailUser.empCode),
      );
    }
    return getDirectSubordinates(detailUser, users);
  }, [detailUser, users]);

  const detailRecentLedger = useMemo(() => {
    if (!detailUser) return [];
    return ledger.filter((tx) => tx.userId === detailUser.id).slice(0, 5);
  }, [detailUser, ledger]);

  const detailSeasonMonths = activeSeason?.months ?? [...TRACKED_MONTH_KEYS];

  const count = (value: UserStatus) => users.filter((user) => user.status === value).length;

  return (
    <>
      <PageHeader
        title="Team & Users"
        description="Employee directory, roles, regions and reporting lines."
      >
        <FilterSelect
          label="Period"
          value={periodFilter}
          onChange={(value) => setFilter("period", value)}
          options={periodOptions.map((o) => ({ value: o.value, label: o.label }))}
          className="w-full sm:w-[215px]"
        />
        <Button onClick={handleOpenUpload}>
          <Upload aria-hidden="true" />
          Upload users
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard
          icon={Users}
          label="Directory records"
          value={formatNumber(users.length)}
          hint={`${formatNumber(count("Active"))} active · ${formatNumber(count("Pending"))} pending · ${formatNumber(count("Inactive"))} inactive`}
        />
        <KpiCard
          icon={UserCheck}
          tone="success"
          label="Active"
          value={formatNumber(count("Active"))}
          hint={`${percent(count("Active"), users.length)}% of the directory`}
        />
        <KpiCard
          icon={UserPlus}
          tone="warning"
          label="Pending activation"
          value={formatNumber(count("Pending"))}
          hint="Have not signed in yet"
        />
        <KpiCard
          icon={UserX}
          tone="neutral"
          label="Inactive"
          value={formatNumber(count("Inactive"))}
          hint="Cannot earn or redeem"
        />
      </div>

      <Tabs defaultValue="directory" className="mt-6">
        <TabsList>
          <TabsTrigger value="directory">Directory</TabsTrigger>
          <TabsTrigger value="mapping">ASM mapping</TabsTrigger>
        </TabsList>
        <TabsContent value="directory">
          <SectionCard>
            <DataTable
              data={filtered}
              columns={columns}
              rowKey={(u) => u.id}
              searchText={(u) => `${u.name} ${u.empCode} ${u.territory} ${u.asm}`}
              searchPlaceholder="Search name or code"
              query={search.q ?? ""}
              onQueryChange={(value) => setFilter("q", value)}
              onRowClick={(u) => setDetailUserId(u.id)}
              initialSort={{ key: "achievement", dir: "desc" }}
              exportName={`team-directory-${periodSlug}`}
              toolbar={
                <>
                  <FilterSelect
                    label="Role"
                    value={role}
                    onChange={(value) => setFilter("role", value)}
                    options={[
                      { value: "all", label: "All roles" },
                      ...ROLES.map((r) => ({ value: r, label: r })),
                    ]}
                    className="w-[130px]"
                  />
                  <FilterSelect
                    label="Region"
                    value={region}
                    onChange={(value) => setFilter("region", value)}
                    options={[
                      { value: "all", label: "All regions" },
                      ...regions.map((r) => ({ value: r.name, label: r.name })),
                    ]}
                    className="w-[140px]"
                  />
                  <FilterSelect
                    label="ASM"
                    value={asmFilter}
                    onChange={(value) => setFilter("asm", value)}
                    options={[
                      { value: "all", label: "All ASMs" },
                      ...asmUsers.map((a) => ({ value: a.name, label: a.name })),
                    ]}
                    className="w-[155px]"
                  />
                  <FilterSelect
                    label="Status"
                    value={status}
                    onChange={(value) => setFilter("status", value)}
                    options={[
                      { value: "all", label: "All statuses" },
                      { value: "Active", label: "Active" },
                      { value: "Pending", label: "Pending" },
                      { value: "Inactive", label: "Inactive" },
                    ]}
                    className="w-[140px]"
                  />
                </>
              }
            />
          </SectionCard>
        </TabsContent>
        <TabsContent value="mapping">
          <SectionCard
            title="ASM mapping"
            description="Each field user reports to one ASM. Change a user's ASM from Edit details in the directory."
          >
            <DataTable
              data={asmUsers}
              columns={asmColumns}
              rowKey={(a) => a.id}
              searchText={(a) => `${a.name} ${a.territory} ${a.region}`}
              searchPlaceholder="Search ASMs"
              onRowClick={(a) => setDetailUserId(a.id)}
              initialSort={{ key: "achievement", dir: "desc" }}
              pageSize={12}
            />
          </SectionCard>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(draft)} onOpenChange={(open) => (open ? undefined : setDraft(null))}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit user</DialogTitle>
            <DialogDescription>Update role, region and ASM mapping.</DialogDescription>
          </DialogHeader>
          {draft ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="user-name">Full name</Label>
                <Input
                  id="user-name"
                  value={draft.name}
                  maxLength={80}
                  onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-code">Employee code</Label>
                <Input
                  id="user-code"
                  value={draft.empCode}
                  maxLength={12}
                  onChange={(event) => setDraft({ ...draft, empCode: event.target.value })}
                  placeholder="KW12345"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-mobile">Mobile number</Label>
                <Input
                  id="user-mobile"
                  value={draft.mobile}
                  maxLength={15}
                  inputMode="tel"
                  onChange={(event) => setDraft({ ...draft, mobile: event.target.value })}
                  placeholder={draft.id ? "Leave blank to keep" : "10-digit mobile"}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-role">Role</Label>
                <Select
                  value={draft.role}
                  onValueChange={(value) => setDraft({ ...draft, role: value as Role })}
                >
                  <SelectTrigger id="user-role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="user-region">Region</Label>
                <Select
                  value={draft.region}
                  onValueChange={(value) =>
                    setDraft({ ...draft, region: value, asm: regionAsms(value)[0]?.name ?? "" })
                  }
                >
                  <SelectTrigger id="user-region">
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
              {draft.role !== "ASM" && draft.role !== "RSM" ? (
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="user-asm">Reports to ASM</Label>
                  <Select
                    value={draft.asm}
                    onValueChange={(value) => setDraft({ ...draft, asm: value })}
                  >
                    <SelectTrigger id="user-asm">
                      <SelectValue placeholder="Choose an ASM" />
                    </SelectTrigger>
                    <SelectContent>
                      {regionAsms(draft.region).map((asm) => (
                        <SelectItem key={asm.id} value={asm.name}>
                          {asm.name} · {asm.territory}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
            </div>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button onClick={saveDraft}>Save changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={uploadOpen}
        onOpenChange={(open) => {
          setUploadOpen(open);
          if (!open) resetUploadDialog();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload users</DialogTitle>
            <DialogDescription>
              Step {uploadStep} of 3 ·{" "}
              {uploadStep === 1
                ? "Choose a .csv, .xlsx, or .xls file."
                : uploadStep === 2
                  ? "Review validation preview before importing."
                  : "Import summary."}
            </DialogDescription>
          </DialogHeader>

          {uploadStep === 1 ? (
            <div className="space-y-4 py-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  Columns: employee code, name, mobile, email (optional), role, region, area,
                  reportsTo
                </span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => downloadUploadTemplate("Participants", users)}
                >
                  <Download className="mr-1 size-3.5" aria-hidden="true" />
                  Download template
                </Button>
              </div>

              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors",
                  isDragging
                    ? "border-primary bg-primary-soft/40"
                    : "border-muted-foreground/25 bg-muted/20",
                )}
              >
                <FileSpreadsheet className="size-9 text-primary" aria-hidden="true" />
                <p className="mt-3 text-sm font-semibold">
                  Drag &amp; drop your CSV or Excel file here
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Supports .csv, .xlsx, .xls up to 25 MB
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Browse Files
                </Button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={handleFileInputChange}
                  className="hidden"
                  aria-label="Choose user upload file"
                />
              </div>

              {fileError ? (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                  {fileError}
                </p>
              ) : null}
            </div>
          ) : null}

          {uploadStep === 2 && parseResult && selectedFile ? (
            <div className="space-y-4 py-1">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                <div className="flex items-center gap-2 font-medium">
                  <FileSpreadsheet className="size-4 text-primary" aria-hidden="true" />
                  <span>{selectedFile.name}</span>
                  <span className="text-muted-foreground">
                    ({formatFileSize(selectedFile.size)})
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={resetUploadDialog}
                >
                  <X className="mr-1 size-3.5" aria-hidden="true" />
                  Change file
                </Button>
              </div>

              {fileError ? (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                  {fileError}
                </p>
              ) : null}

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                {[
                  { label: "Total rows", value: parseResult.totalRows },
                  { label: "Valid rows", value: parseResult.validRows.length },
                  { label: "New users", value: parseResult.newUsersCount },
                  { label: "Updated users", value: parseResult.updatedUsersCount },
                  { label: "Errors", value: parseResult.errors.length },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-lg border p-2.5 text-center">
                    <p className="text-[11px] font-medium text-muted-foreground">{stat.label}</p>
                    <p className="mt-0.5 text-lg font-bold tabular-nums">
                      {formatNumber(stat.value)}
                    </p>
                  </div>
                ))}
              </div>

              {parseResult.previewRows.length > 0 ? (
                <div className="max-h-60 overflow-y-auto rounded-lg border">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 border-b bg-muted">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold">Row</th>
                        <th className="px-3 py-2 text-left font-semibold">User</th>
                        <th className="px-3 py-2 text-left font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {parseResult.previewRows.slice(0, 50).map((row) => (
                        <tr key={row.rowNumber}>
                          <td className="px-3 py-2 tabular-nums text-muted-foreground">
                            {row.rowNumber}
                          </td>
                          <td className="px-3 py-2 font-medium">{row.summary}</td>
                          <td className="px-3 py-2">
                            {row.valid ? (
                              <StatusBadge tone="success">Valid</StatusBadge>
                            ) : (
                              <span className="text-destructive">{row.error}</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              <DialogFooter className="flex-wrap gap-2 sm:justify-between">
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setUploadStep(1)}>
                    Back
                  </Button>
                  {parseResult.errors.length > 0 ? (
                    <Button type="button" variant="outline" onClick={downloadErrorReport}>
                      <Download aria-hidden="true" />
                      Download error report
                    </Button>
                  ) : null}
                </div>
                <Button
                  type="button"
                  disabled={parseResult.validRows.length === 0}
                  onClick={handleConfirmImport}
                >
                  Confirm &amp; Import ({formatNumber(parseResult.validRows.length)})
                </Button>
              </DialogFooter>
            </div>
          ) : null}

          {uploadStep === 3 && importSummary ? (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-3 rounded-xl border bg-success-soft p-4 text-success">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold">
                    {importSummary.added} added, {importSummary.updated} updated,{" "}
                    {importSummary.skipped} skipped
                  </p>
                  <p className="mt-0.5 text-xs">
                    Imported from {importSummary.fileName} and logged to Data Uploads &amp; Settings
                    audit log.
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => {
                    setUploadOpen(false);
                    resetUploadDialog();
                  }}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(detailUser)}
        onOpenChange={(open) => (open ? undefined : setDetailUserId(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          {detailUser ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle>{detailUser.name}</DialogTitle>
                  <StatusBadge tone={statusTone[detailUser.status]}>
                    {detailUser.status}
                  </StatusBadge>
                </div>
                <DialogDescription>
                  {detailUser.empCode} · {detailUser.role} · {detailUser.region} ·{" "}
                  {detailUser.territory} · {detailUser.mobile}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border p-3 text-xs">
                  <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                    Reports to
                  </p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {detailManager
                      ? `${detailManager.name} (${detailManager.role})`
                      : detailUser.asm !== "—"
                        ? `${detailUser.asm} (ASM)`
                        : "—"}
                  </p>
                </div>
                <div className="rounded-lg border p-3 text-xs">
                  <p className="font-semibold uppercase tracking-wide text-muted-foreground">
                    People under them ({formatNumber(detailSubordinates.length)})
                  </p>
                  {detailSubordinates.length > 0 ? (
                    <p className="mt-1 line-clamp-2 text-xs text-foreground">
                      {detailSubordinates.map((s) => s.name).join(", ")}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-muted-foreground">No direct reports</p>
                  )}
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {(() => {
                  const totals = periodTotalsByUser.get(detailUser.id) ?? {
                    placed: 0,
                    target: 0,
                  };
                  const pct = percent(totals.placed, totals.target);
                  return (
                    <div className="rounded-lg border p-3">
                      <dt className="text-xs text-muted-foreground">
                        Placed / target · {periodLabel}
                      </dt>
                      <dd className="mt-1 text-base font-bold tabular-nums">
                        {formatNumber(totals.placed)} / {formatNumber(totals.target)}
                      </dd>
                      <dd
                        className={cn("text-xs font-semibold", toneTextClass(achievementTone(pct)))}
                      >
                        {pct}% achieved
                      </dd>
                    </div>
                  );
                })()}
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Scoop Stones</dt>
                  <dd className="mt-1 flex items-center gap-1 text-base font-bold tabular-nums">
                    <Star className="size-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                    {detailUser.stonesUnlocked ?? 0}/3
                  </dd>
                </div>
                <div className="col-span-2 rounded-lg border p-3 sm:col-span-1">
                  <dt className="text-xs text-muted-foreground">Scoops balance</dt>
                  <dd className="mt-1 text-base font-bold tabular-nums">
                    {formatNumber(detailUser.scoops)}
                  </dd>
                  <dd className="text-xs text-success">
                    ₹{formatNumber(scoopsToRupees(detailUser.scoops, settings.scoopsPerRupee))}
                  </dd>
                </div>
              </dl>

              <div className="mt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Month-by-month placements ({activeSeason?.name ?? "Season"})
                </h3>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {detailSeasonMonths.map((mk) => {
                    const r = getUserRollup(detailUser, users, mk as TrackedMonthKey);
                    return (
                      <div key={mk} className="rounded-lg border bg-muted/20 px-3 py-2 text-xs">
                        <p className="font-medium text-muted-foreground">
                          {formatMonthShortLabel(mk)}
                        </p>
                        <p className="mt-0.5 font-bold tabular-nums">
                          {formatNumber(r.placements)} / {formatNumber(r.target)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Last {detailRecentLedger.length} ledger entries
                </h3>
                {detailRecentLedger.length > 0 ? (
                  <ul className="divide-y rounded-lg border">
                    {detailRecentLedger.map((tx) => (
                      <li
                        key={tx.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <Coins
                            className="size-3.5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{tx.description}</p>
                            <p className="text-muted-foreground">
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
                  <p className="rounded-lg border p-3 text-center text-xs text-muted-foreground">
                    No ledger entries for {detailUser.name}.
                  </p>
                )}
              </div>

              <DialogFooter className="mt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const targetUser = detailUser;
                    setDetailUserId(null);
                    setDraft({
                      id: targetUser.id,
                      name: targetUser.name,
                      empCode: targetUser.empCode,
                      role: targetUser.role,
                      region: targetUser.region,
                      asm:
                        targetUser.asm === "—"
                          ? (regionAsms(targetUser.region)[0]?.name ?? "")
                          : targetUser.asm,
                      mobile: "",
                    });
                  }}
                >
                  <Pencil aria-hidden="true" />
                  Edit
                </Button>
                {detailUser.status === "Active" ? (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => setStatusConfirm({ user: detailUser, nextStatus: "Inactive" })}
                  >
                    Deactivate
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={() => setStatusConfirm({ user: detailUser, nextStatus: "Active" })}
                  >
                    Activate
                  </Button>
                )}
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(statusConfirm)}
        onOpenChange={(open) => (open ? undefined : setStatusConfirm(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusConfirm?.nextStatus === "Inactive" ? "Deactivate user?" : "Activate user?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusConfirm?.nextStatus === "Inactive"
                ? `Are you sure you want to deactivate ${statusConfirm?.user.name}? They will no longer be able to earn or redeem Scoops.`
                : `Are you sure you want to activate ${statusConfirm?.user.name}?`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (statusConfirm) {
                  setStatus(statusConfirm.user, statusConfirm.nextStatus);
                  setStatusConfirm(null);
                }
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
