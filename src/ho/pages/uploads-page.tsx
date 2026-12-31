import {
  AlertTriangle,
  CheckCircle2,
  CloudUpload,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  Loader2,
  Lock,
  MoreHorizontal,
  Upload,
  X,
  XCircle,
} from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { downloadCsv } from "@/lib/export";
import { formatNumber, percent } from "@/lib/format";
import { getUserRollup } from "@/lib/metrics";
import {
  UPLOAD_TYPES,
  type TrackedMonthKey,
  type UploadRecord,
  type UploadStatus,
  type UploadType,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import {
  applyParsedUpload,
  downloadUploadTemplate,
  parseAutoDetectedUploadBuffer,
  type UploadParseResult,
} from "@/lib/upload-parser";
import { cn } from "@/lib/utils";

const title = "Data Uploads";
const description = "Manage programme data imports and monitor upload activity.";

const MAX_FILE_BYTES = 25 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".csv", ".xlsx", ".xls"] as const;

const statusTone: Record<UploadStatus, Tone> = {
  Completed: "success",
  "Completed with errors": "warning",
  Failed: "danger",
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function validateUploadFile(file: File): string | null {
  const lower = file.name.toLowerCase();
  const hasAllowedExtension = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExtension) {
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
  const day = now.toLocaleDateString("en-IN", { day: "numeric" });
  const month = now.toLocaleDateString("en-IN", { month: "short" });
  const time = now.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return `${weekday}, ${day} ${month}, ${time}`;
}

const MONTH_SHORT = [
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

const MONTH_LONG = [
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

function formatMonthYearLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split("-");
  const mIdx = Number(mStr) - 1;
  return `${MONTH_LONG[mIdx] ?? mStr} ${yStr}`;
}

type MonthAccess = "current" | "previous" | "older" | "future";

function toMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, "0")}`;
}

function getMonthAccess(
  year: number,
  monthIndex: number,
  now: Date,
): { access: MonthAccess; opensOn: string } {
  const curYear = now.getFullYear();
  const curMonth = now.getMonth();
  const prevYear = curMonth === 0 ? curYear - 1 : curYear;
  const prevMonth = curMonth === 0 ? 11 : curMonth - 1;

  if (year === curYear && monthIndex === curMonth) {
    return { access: "current", opensOn: "" };
  }
  if (year === prevYear && monthIndex === prevMonth) {
    return { access: "previous", opensOn: "" };
  }
  if (year > curYear || (year === curYear && monthIndex > curMonth)) {
    return { access: "future", opensOn: `Opens on 1 ${MONTH_SHORT[monthIndex]} ${year}` };
  }
  return { access: "older", opensOn: "" };
}

export function UploadsPage() {
  const {
    uploads,
    setUploads,
    monthlyData,
    setMonthlyData,
    users,
    setUsers,
    ledger,
    setLedger,
    achievementRatios,
    settings,
  } = useStore();

  const now = useMemo(() => new Date(), []);
  const currentYear = now.getFullYear();
  const currentMonthIndex = now.getMonth();
  const currentMonthKey = toMonthKey(currentYear, currentMonthIndex);

  const latestUploadedMonthKey = useMemo(() => {
    const keys = uploads
      .map((u) => u.monthKey)
      .filter((k) => /^\d{4}-\d{2}$/.test(k))
      .sort();
    return keys[keys.length - 1] ?? currentMonthKey;
  }, [uploads, currentMonthKey]);

  const defaultYear = Number(latestUploadedMonthKey.slice(0, 4)) || currentYear;

  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(latestUploadedMonthKey);
  const [historyMonthFilter, setHistoryMonthFilter] = useState<string | null>(
    latestUploadedMonthKey,
  );

  const availableYears = useMemo(() => {
    const yearSet = new Set<number>([currentYear - 1, currentYear, currentYear + 1, defaultYear]);
    for (const u of uploads) {
      if (/^\d{4}-\d{2}$/.test(u.monthKey)) {
        yearSet.add(Number(u.monthKey.slice(0, 4)));
      }
    }
    return [...yearSet].sort((a, b) => a - b);
  }, [uploads, currentYear, defaultYear]);

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [detailId, setDetailId] = useState<string | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [overwriteConfirmOpen, setOverwriteConfirmOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parseResult, setParseResult] = useState<UploadParseResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const detail = uploads.find((item) => item.id === detailId) ?? null;

  const selectedMonthSummary = useMemo(() => {
    const [yStr, mStr] = selectedMonthKey.split("-");
    const year = Number(yStr) || selectedYear;
    const monthIdx = Math.max(0, (Number(mStr) || 1) - 1);
    const { access } = getMonthAccess(year, monthIdx, now);
    const eligible = access === "current" || access === "previous";
    const monthUploads = uploads.filter((u) => u.monthKey === selectedMonthKey);
    const latest = monthUploads[0] ?? null;

    const rssmUsers = users.filter((u) => u.role === "RSSM");
    const rssmTarget = rssmUsers.reduce(
      (sum, u) => sum + (u.monthlyTargets[selectedMonthKey as TrackedMonthKey] ?? 0),
      0,
    );
    const rssmPlaced = rssmUsers.reduce(
      (sum, u) => sum + (u.monthlyPlacements[selectedMonthKey as TrackedMonthKey] ?? 0),
      0,
    );
    const achievedPct = percent(rssmPlaced, rssmTarget);

    const errorRows = monthUploads.reduce((sum, u) => sum + u.errors, 0);
    const validationErrors = monthUploads.flatMap((u) =>
      u.validationErrors.map((err) => ({ file: u.file, ...err })),
    );

    const statusLabel = monthUploads.length > 0 ? "Uploaded" : eligible ? "Open" : "Locked";
    const statusToneValue: Tone =
      monthUploads.length > 0 ? "success" : eligible ? "danger" : "neutral";

    return {
      label: formatMonthYearLabel(selectedMonthKey),
      eligible,
      monthUploads,
      latest,
      rssmTarget,
      rssmPlaced,
      achievedPct,
      errorRows,
      validationErrors,
      statusLabel,
      statusToneValue,
    };
  }, [selectedMonthKey, selectedYear, now, uploads, users]);

  const handleDownloadSelectedMonthErrors = () => {
    if (selectedMonthSummary.validationErrors.length === 0) return;
    downloadCsv(
      `upload-errors-${selectedMonthKey}`,
      ["File", "Row Number", "Field", "Error Description", "Suggested Correction"],
      selectedMonthSummary.validationErrors.map((err) => [
        err.file,
        err.row,
        err.field,
        err.description,
        err.suggestion,
      ]),
    );
    toast.success(`Error report downloaded for ${selectedMonthSummary.label}`);
  };

  // BDA & CSO / SE / CSE roll-ups calculated from direct reports (reportsTo) for the selected month
  const bdaCsoRollups = useMemo(() => {
    const managers = users.filter((u) => u.role === "BDA" || u.role === "CSO / SE / CSE");
    return managers.map((mgr) => {
      const rollup = getUserRollup(mgr, users, selectedMonthKey as TrackedMonthKey);
      return {
        id: mgr.id,
        name: mgr.name,
        empCode: mgr.empCode,
        role: mgr.role,
        region: mgr.region,
        rssmCount: rollup.subordinateCount,
        target: rollup.target,
        placed: rollup.placements,
      };
    });
  }, [users, selectedMonthKey]);

  const filtered = uploads.filter(
    (item) =>
      (statusFilter === "all" || item.status === statusFilter) &&
      (typeFilter === "all" || item.type === typeFilter) &&
      (!historyMonthFilter || item.monthKey === historyMonthFilter),
  );

  const totalUploads = uploads.length;
  const completedUploads = uploads.filter((item) => item.status === "Completed").length;
  const completedWithErrorsUploads = uploads.filter(
    (item) => item.status === "Completed with errors",
  ).length;
  const failedUploads = uploads.filter((item) => item.status === "Failed").length;
  const totalAttemptedRecords = uploads.reduce((sum, item) => sum + item.records, 0);
  const totalSuccessfulRecords = uploads.reduce((sum, item) => sum + item.successfulRecords, 0);
  const totalFailedRecords = uploads.reduce((sum, item) => sum + item.errors, 0);

  const resetDialog = () => {
    setSelectedFile(null);
    setParseResult(null);
    setFileError(null);
    setIsDragging(false);
    setIsUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleOpenUpload = () => {
    resetDialog();
    setUploadOpen(true);
  };

  const handleDialogOpenChange = (open: boolean) => {
    if (isUploading) return;
    setUploadOpen(open);
    if (!open) resetDialog();
  };

  const runParsePreview = async (file: File) => {
    try {
      const buffer = await file.arrayBuffer();
      const detected = parseAutoDetectedUploadBuffer(buffer, users, now);
      if (detected.error || !detected.parseResult) {
        setParseResult(null);
        setFileError(
          detected.error ?? "We couldn't tell what this file is. Use one of the templates.",
        );
        return;
      }
      setParseResult(detected.parseResult);
      if (detected.parseResult.missingColumns.length > 0) {
        setFileError(`Missing required columns: ${detected.parseResult.missingColumns.join(", ")}`);
      } else {
        setFileError(null);
      }
    } catch {
      setParseResult(null);
      setFileError("Could not read this file. Please ensure it is a valid .xlsx, .xls, or .csv.");
    }
  };

  const handleSelectFile = (file: File | null) => {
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
    void runParsePreview(file);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    handleSelectFile(file);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isUploading) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    if (isUploading) return;
    const file = event.dataTransfer.files?.[0] ?? null;
    handleSelectFile(file);
  };

  const executeRealImport = () => {
    if (!selectedFile || !parseResult) return;
    setIsUploading(true);
    try {
      const { nextUsers, nextLedger, nextMonthlyData, uploadRecord } = applyParsedUpload({
        parseResult,
        fileName: selectedFile.name,
        fileSizeLabel: formatFileSize(selectedFile.size),
        uploadedBy: settings.adminName,
        dateLabel: formatNowLabel(),
        users,
        ledger,
        monthlyData,
        achievementRatios,
      });

      setUsers(nextUsers);
      setLedger(nextLedger);
      setMonthlyData(nextMonthlyData);
      setUploads((prev) => [uploadRecord, ...prev]);

      setIsUploading(false);
      setUploadOpen(false);
      resetDialog();

      if (uploadRecord.status === "Failed") {
        toast.error(`${uploadRecord.file} failed validation. Open Details to review errors.`);
      } else if (uploadRecord.status === "Completed with errors") {
        toast.warning(
          `${uploadRecord.file} imported ${formatNumber(uploadRecord.successfulRecords)} valid rows with ${uploadRecord.errors} errors.`,
        );
      } else {
        toast.success(
          `${uploadRecord.file} imported (${formatNumber(uploadRecord.successfulRecords)} rows updated).`,
        );
      }
    } catch {
      setIsUploading(false);
      toast.error("Failed to import rows. Please check the file and try again.");
    }
  };

  const handleSimulateUpload = () => {
    if (!selectedFile || !parseResult) {
      setFileError("Please choose a CSV or Excel file to upload.");
      return;
    }
    if (parseResult.validRows.length === 0) {
      setFileError("No valid rows to import. Download the error report to fix issues.");
      toast.error("No valid rows to import.");
      return;
    }

    const monthsToCheck = parseResult.targetMonthKeys;
    const hasExistingData =
      monthsToCheck.length > 0 &&
      uploads.some(
        (u) =>
          monthsToCheck.includes(u.monthKey) &&
          u.type === parseResult.type &&
          u.status !== "Failed",
      );
    if (hasExistingData) {
      setOverwriteConfirmOpen(true);
      return;
    }

    executeRealImport();
  };

  const handleDownloadPreviewErrors = () => {
    if (!parseResult || parseResult.errors.length === 0 || !selectedFile) return;
    const baseName = selectedFile.name.replace(/\.[^.]+$/, "");
    downloadCsv(
      `${baseName}-error-report`,
      ["Row Number", "Field", "Error Description", "Suggested Correction"],
      parseResult.errors.map((err) => [err.row, err.field, err.description, err.suggestion]),
    );
    toast.success(`Error report downloaded for ${selectedFile.name}`);
  };

  const handleDownloadErrors = (record: UploadRecord) => {
    if (record.validationErrors.length === 0) {
      toast.info(`No validation errors found for ${record.file}.`);
      return;
    }
    const baseName = record.file.replace(/\.[^.]+$/, "");
    downloadCsv(
      `${baseName}-error-report`,
      ["Row Number", "Field", "Error Description", "Suggested Correction"],
      record.validationErrors.map((err) => [err.row, err.field, err.description, err.suggestion]),
    );
    toast.success(`Error report downloaded for ${record.file}`);
  };

  const columns: Column<UploadRecord>[] = [
    {
      key: "file",
      header: "File Name",
      sortValue: (u) => u.file,
      className: "min-w-[220px]",
      cell: (u) => (
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <FileSpreadsheet className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{u.file}</p>
            <p className="text-xs text-muted-foreground">{u.fileSize}</p>
          </div>
        </div>
      ),
    },
    {
      key: "type",
      header: "Upload Type",
      sortValue: (u) => u.type,
      className: "whitespace-nowrap",
      cell: (u) => <span className="font-medium">{u.type}</span>,
    },
    {
      key: "uploadedBy",
      header: "Uploaded By",
      sortValue: (u) => u.uploadedBy,
      className: "whitespace-nowrap",
      cell: (u) => u.uploadedBy,
    },
    {
      key: "date",
      header: "Upload Date",
      sortValue: (u) => u.date,
      className: "whitespace-nowrap",
      cell: (u) => <span className="whitespace-nowrap text-muted-foreground">{u.date}</span>,
    },
    {
      key: "records",
      header: "Total Records",
      align: "right",
      sortValue: (u) => u.records,
      className: "whitespace-nowrap",
      cell: (u) => formatNumber(u.records),
    },
    {
      key: "successfulRecords",
      header: "Successful Records",
      align: "right",
      sortValue: (u) => u.successfulRecords,
      className: "whitespace-nowrap",
      cell: (u) => (
        <span className="font-medium text-success">{formatNumber(u.successfulRecords)}</span>
      ),
    },
    {
      key: "errors",
      header: "Failed Records",
      align: "right",
      sortValue: (u) => u.errors,
      className: "whitespace-nowrap",
      cell: (u) => (
        <span className={cn(u.errors > 0 ? "font-semibold text-primary" : "text-muted-foreground")}>
          {formatNumber(u.errors)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (u) => u.status,
      className: "whitespace-nowrap",
      cell: (u) => <StatusBadge tone={statusTone[u.status]}>{u.status}</StatusBadge>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      cell: (u) => (
        <div onClick={(event) => event.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Actions for ${u.file}`}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setDetailId(u.id)}>
                <Eye aria-hidden="true" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => handleDownloadErrors(u)}>
                <Download aria-hidden="true" />
                Download Error Report
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={title} description={description}>
        <Button onClick={() => handleOpenUpload()} className="w-full sm:w-auto">
          <Upload aria-hidden="true" />
          Upload New File
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <KpiCard
          icon={CloudUpload}
          tone="neutral"
          label="Total Uploads"
          value={formatNumber(totalUploads)}
          hint={uploads[0] ? `Latest: ${uploads[0].date}` : "No uploads yet"}
        />
        <KpiCard
          icon={CheckCircle2}
          tone="success"
          label="Completed"
          value={formatNumber(completedUploads)}
          hint={`${percent(completedUploads, totalUploads)}% with no validation errors`}
        />
        <KpiCard
          icon={AlertTriangle}
          tone="warning"
          label="Completed with Errors"
          value={formatNumber(completedWithErrorsUploads)}
          hint="Completed with record-level errors"
        />
        <KpiCard
          icon={XCircle}
          tone="danger"
          label="Failed"
          value={formatNumber(failedUploads)}
          hint={failedUploads > 0 ? "Upload jobs could not complete" : "All upload jobs completed"}
        />
        <KpiCard
          icon={Database}
          tone="info"
          label="Total Records Processed"
          value={formatNumber(totalAttemptedRecords)}
          hint={`Attempted total: ${formatNumber(totalSuccessfulRecords)} successful · ${formatNumber(totalFailedRecords)} failed`}
        />
      </div>

      {/* Compact Monthly Upload Calendar */}
      <SectionCard
        className="mt-6"
        title="Monthly Upload Calendar"
        description="Uploads open for the current and previous month only."
        action={
          <Select value={String(selectedYear)} onValueChange={(v) => setSelectedYear(Number(v))}>
            <SelectTrigger className="w-[100px]" aria-label="Select year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {availableYears.map((yr) => (
                <SelectItem key={yr} value={String(yr)}>
                  {yr}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      >
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {MONTH_SHORT.map((mName, idx) => {
            const key = toMonthKey(selectedYear, idx);
            const { access } = getMonthAccess(selectedYear, idx, now);
            const eligible = access === "current" || access === "previous";
            const monthUploads = uploads.filter((u) => u.monthKey === key);
            const isSelected = selectedMonthKey === key;

            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelectedMonthKey(key);
                  setHistoryMonthFilter(key);
                }}
                className={cn(
                  "flex min-h-[56px] cursor-pointer flex-col justify-between rounded-lg border px-2.5 py-1.5 text-left transition-colors hover:bg-accent/40",
                  monthUploads.length > 0
                    ? "border-border bg-card"
                    : eligible
                      ? "border-primary/70 bg-primary-soft/20"
                      : "border-border bg-muted/40 text-muted-foreground",
                  isSelected && "border-foreground ring-1 ring-foreground/25",
                )}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={cn(
                      "text-xs font-bold",
                      monthUploads.length === 0 && !eligible
                        ? "text-muted-foreground"
                        : "text-foreground",
                    )}
                  >
                    {mName}
                  </span>
                  {monthUploads.length > 0 ? (
                    <CheckCircle2 className="size-3.5 shrink-0 text-success" aria-hidden="true" />
                  ) : eligible ? (
                    <span className="text-[10px] font-semibold text-primary">
                      {access === "current" ? "Current" : "Previous"}
                    </span>
                  ) : (
                    <Lock className="size-3 shrink-0 text-muted-foreground" aria-hidden="true" />
                  )}
                </div>

                {monthUploads.length > 0 ? (
                  <span className="text-[11px] font-medium text-muted-foreground">
                    {monthUploads.length} {monthUploads.length === 1 ? "file" : "files"}
                  </span>
                ) : eligible ? (
                  <span className="text-[11px] font-semibold text-primary">Open</span>
                ) : null}
              </button>
            );
          })}
        </div>

        <p className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="size-3 text-success" aria-hidden="true" />
            Uploaded
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <span
              className="inline-block size-2.5 rounded-xs border border-primary"
              aria-hidden="true"
            />
            Open
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Lock className="size-3 text-muted-foreground" aria-hidden="true" />
            Locked
          </span>
        </p>

        {/* Selected Month Summary Panel */}
        <div className="mt-3 flex flex-col gap-2 rounded-lg border bg-muted/25 px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-bold text-foreground">
                {selectedMonthSummary.label}
              </span>
              <StatusBadge tone={selectedMonthSummary.statusToneValue} dot={false}>
                {selectedMonthSummary.statusLabel}
              </StatusBadge>
            </div>

            {selectedMonthSummary.monthUploads.length === 0 && !selectedMonthSummary.eligible ? (
              <p className="text-xs text-muted-foreground">No uploads for this month.</p>
            ) : (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span>
                  {selectedMonthSummary.monthUploads.length > 0 && selectedMonthSummary.latest
                    ? `${selectedMonthSummary.monthUploads.length} ${selectedMonthSummary.monthUploads.length === 1 ? "file" : "files"} · ${selectedMonthSummary.latest.file} · ${selectedMonthSummary.latest.date}`
                    : "0 files uploaded yet"}
                </span>
                <span>
                  RSSM:{" "}
                  <strong className="text-foreground">
                    {formatNumber(selectedMonthSummary.rssmPlaced)}
                  </strong>{" "}
                  / {formatNumber(selectedMonthSummary.rssmTarget)} (
                  {selectedMonthSummary.achievedPct}%)
                </span>
                {selectedMonthSummary.errorRows > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-warning">
                    {formatNumber(selectedMonthSummary.errorRows)} rows with errors
                    {selectedMonthSummary.validationErrors.length > 0 ? (
                      <button
                        type="button"
                        onClick={handleDownloadSelectedMonthErrors}
                        className="cursor-pointer font-semibold text-primary underline-offset-2 hover:underline"
                      >
                        Download error report
                      </button>
                    ) : null}
                  </span>
                ) : null}
              </div>
            )}
          </div>

          {selectedMonthSummary.eligible ? (
            <Button
              type="button"
              size="sm"
              className="shrink-0 self-start sm:self-center"
              onClick={handleOpenUpload}
            >
              <Upload aria-hidden="true" />
              Upload file
            </Button>
          ) : null}
        </div>
      </SectionCard>

      {/* BDA & CSO Calculated Roll-ups */}
      <SectionCard
        className="mt-6"
        title="BDA & CSO Calculated Roll-ups (From RSSM Teams)"
        description="BDA and CSO targets and achievements are never uploaded directly; they roll up automatically from their reporting RSSM teams."
      >
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[540px] text-sm">
            <thead>
              <tr className="border-b bg-muted/60">
                <th
                  scope="col"
                  className="h-9 px-3 text-left text-xs font-semibold text-muted-foreground"
                >
                  Manager
                </th>
                <th
                  scope="col"
                  className="h-9 px-3 text-left text-xs font-semibold text-muted-foreground"
                >
                  Role
                </th>
                <th
                  scope="col"
                  className="h-9 px-3 text-left text-xs font-semibold text-muted-foreground"
                >
                  Region
                </th>
                <th
                  scope="col"
                  className="h-9 px-3 text-right text-xs font-semibold text-muted-foreground"
                >
                  RSSMs
                </th>
                <th
                  scope="col"
                  className="h-9 px-3 text-right text-xs font-semibold text-muted-foreground"
                >
                  Rolled-up Target
                </th>
                <th
                  scope="col"
                  className="h-9 px-3 text-right text-xs font-semibold text-muted-foreground"
                >
                  Rolled-up Placements
                </th>
              </tr>
            </thead>
            <tbody>
              {bdaCsoRollups.slice(0, 8).map((row) => (
                <tr key={row.id} className="border-b last:border-b-0">
                  <td className="px-3 py-2.5 font-semibold">
                    {row.name}{" "}
                    <span className="font-mono text-xs font-normal text-muted-foreground">
                      ({row.empCode})
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusBadge tone="neutral" dot={false}>
                      {row.role}
                    </StatusBadge>
                  </td>
                  <td className="px-3 py-2.5">{row.region}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatNumber(row.rssmCount)}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">
                    {formatNumber(row.target)}
                  </td>
                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums">
                    {formatNumber(row.placed)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <SectionCard
        className="mt-6 [&_.overflow-x-auto]:pb-1 [&_.overflow-x-auto]:[scrollbar-width:thin]"
        title="Upload history"
        description="Click any upload row or use Actions to inspect validation results and download error reports."
      >
        <DataTable
          data={filtered}
          columns={columns}
          rowKey={(u) => u.id}
          searchText={(u) => u.file}
          searchPlaceholder="Search by file name"
          onRowClick={(u) => setDetailId(u.id)}
          exportName="scoop-club-upload-history"
          emptyMessage="No uploads match the selected filters."
          toolbar={
            <>
              {historyMonthFilter ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1.5"
                  onClick={() => setHistoryMonthFilter(null)}
                >
                  Month: {historyMonthFilter}
                  <X className="size-3.5" aria-hidden="true" />
                </Button>
              ) : null}
              <FilterSelect
                label="Upload Type"
                value={typeFilter}
                onChange={setTypeFilter}
                options={[
                  { value: "all", label: "All types" },
                  ...UPLOAD_TYPES.map((t) => ({ value: t, label: t })),
                  { value: "Rewards", label: "Rewards" },
                  { value: "Voucher Codes", label: "Voucher Codes" },
                ]}
                className="w-full sm:w-[180px]"
              />
              <FilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "Completed", label: "Completed" },
                  { value: "Completed with errors", label: "Completed with errors" },
                  { value: "Failed", label: "Failed" },
                ]}
                className="w-full sm:w-[195px]"
              />
            </>
          }
        />
      </SectionCard>

      <Dialog open={uploadOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload New File</DialogTitle>
            <DialogDescription>
              Drop a .csv, .xlsx, or .xls file (up to 25 MB). Upload type and month are detected
              from the header row.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border bg-muted/20 px-3 py-2 text-xs">
              <span className="font-medium text-muted-foreground">Download template:</span>
              {UPLOAD_TYPES.map((t) => (
                <Button
                  key={t}
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => {
                    downloadUploadTemplate(t, users);
                    toast.success(`${t} template downloaded.`);
                  }}
                >
                  <Download className="mr-1 size-3.5" aria-hidden="true" />
                  {t}
                </Button>
              ))}
            </div>

            <div className="space-y-2">
              <Label>Data File (.csv, .xlsx, .xls)</Label>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleInputChange}
                className="sr-only"
                aria-label="Choose data file"
              />
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-7 text-center transition-colors",
                  isDragging ? "border-primary bg-primary-soft/50" : "border-border bg-muted/30",
                  fileError && "border-primary/70",
                )}
              >
                {selectedFile ? (
                  <div className="flex w-full items-center justify-between gap-3 text-left">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-success-soft text-success">
                        <FileSpreadsheet className="size-5" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{selectedFile.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatFileSize(selectedFile.size)}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8 shrink-0"
                      disabled={isUploading}
                      onClick={() => {
                        setSelectedFile(null);
                        setParseResult(null);
                        setFileError(null);
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      aria-label="Remove selected file"
                    >
                      <X className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                ) : (
                  <>
                    <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary">
                      <CloudUpload className="size-5" aria-hidden="true" />
                    </span>
                    <p className="mt-3 text-sm font-semibold">Drag and drop your file here</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Supports .csv, .xlsx, and .xls up to 25 MB
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-4"
                      disabled={isUploading}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      Browse Files
                    </Button>
                  </>
                )}
              </div>
            </div>

            {parseResult ? (
              <div className="space-y-3 rounded-xl border bg-card p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <StatusBadge tone="info" dot={false}>
                      Detected: {parseResult.type}
                    </StatusBadge>
                    {Object.entries(parseResult.monthCounts).map(([mk, count]) => (
                      <StatusBadge key={mk} tone="neutral" dot={false}>
                        {mk}: {formatNumber(count)}
                      </StatusBadge>
                    ))}
                    <StatusBadge tone="neutral" dot={false}>
                      Total rows: {formatNumber(parseResult.totalRows)}
                    </StatusBadge>
                    <StatusBadge tone="success" dot={false}>
                      Valid: {formatNumber(parseResult.validRows.length)}
                    </StatusBadge>
                    <StatusBadge
                      tone={parseResult.errors.length > 0 ? "danger" : "neutral"}
                      dot={false}
                    >
                      Errors: {formatNumber(parseResult.errors.length)}
                    </StatusBadge>
                  </div>
                  {parseResult.errors.length > 0 ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleDownloadPreviewErrors}
                    >
                      <Download aria-hidden="true" />
                      Download error report
                    </Button>
                  ) : null}
                </div>

                {parseResult.previewRows.length > 0 ? (
                  <div className="max-h-48 overflow-auto rounded-lg border">
                    <table className="w-full text-xs">
                      <thead>
                        <tr className="border-b bg-muted/60">
                          <th className="h-8 px-2.5 text-left font-semibold text-muted-foreground">
                            Row
                          </th>
                          <th className="h-8 px-2.5 text-left font-semibold text-muted-foreground">
                            Record
                          </th>
                          <th className="h-8 px-2.5 text-right font-semibold text-muted-foreground">
                            Validation
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {parseResult.previewRows.slice(0, 50).map((r) => (
                          <tr key={r.rowNumber} className="border-b last:border-b-0">
                            <td className="px-2.5 py-1.5 font-mono">#{r.rowNumber}</td>
                            <td className="px-2.5 py-1.5">
                              <p className="font-medium">{r.summary}</p>
                              {r.error ? <p className="text-primary">{r.error}</p> : null}
                            </td>
                            <td className="px-2.5 py-1.5 text-right">
                              <StatusBadge tone={r.valid ? "success" : "danger"} dot={false}>
                                {r.valid ? "Valid" : "Error"}
                              </StatusBadge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ) : null}

            {fileError ? (
              <div
                className="flex items-start gap-2 rounded-lg bg-primary-soft p-3 text-xs font-medium text-primary"
                role="alert"
              >
                <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{fileError}</span>
              </div>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isUploading}
              onClick={() => handleDialogOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                !selectedFile || !parseResult || parseResult.validRows.length === 0 || isUploading
              }
              onClick={handleSimulateUpload}
            >
              {isUploading ? (
                <>
                  <Loader2 className="animate-spin" aria-hidden="true" />
                  Importing...
                </>
              ) : (
                <>
                  <Upload aria-hidden="true" />
                  Import {parseResult ? `${parseResult.validRows.length} ` : ""}Valid Rows
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Overwrite Confirmation Dialog */}
      <AlertDialog open={overwriteConfirmOpen} onOpenChange={setOverwriteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Overwrite existing monthly data?</AlertDialogTitle>
            <AlertDialogDescription>
              An upload for <strong>{parseResult?.type ?? "this type"}</strong> already exists for{" "}
              <strong>{parseResult?.targetMonthKeys.join(", ") || "the selected month"}</strong>.
              Confirming will overwrite the existing monthly data in demo state.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setOverwriteConfirmOpen(false);
                executeRealImport();
              }}
            >
              Confirm Overwrite
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog
        open={Boolean(detail)}
        onOpenChange={(open) => (open ? undefined : setDetailId(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {detail ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle className="truncate">{detail.file}</DialogTitle>
                  <StatusBadge tone={statusTone[detail.status]}>{detail.status}</StatusBadge>
                </div>
                <DialogDescription>
                  {detail.type} · {detail.fileSize} · Uploaded by {detail.uploadedBy} on{" "}
                  {detail.date}
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4">
                <h3 className="text-sm font-semibold">Upload summary</h3>
                <dl className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">Total records</dt>
                    <dd className="mt-1 text-lg font-bold tabular-nums">
                      {formatNumber(detail.records)}
                    </dd>
                  </div>
                  <div className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">Successful records</dt>
                    <dd className="mt-1 text-lg font-bold text-success tabular-nums">
                      {formatNumber(detail.successfulRecords)}
                    </dd>
                  </div>
                  <div className="rounded-lg border p-3">
                    <dt className="text-xs text-muted-foreground">Failed records</dt>
                    <dd
                      className={cn(
                        "mt-1 text-lg font-bold tabular-nums",
                        detail.errors > 0 && "text-primary",
                      )}
                    >
                      {formatNumber(detail.errors)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold">Validation errors</h3>
                    <p className="text-xs text-muted-foreground">
                      {detail.validationErrors.length > 0
                        ? `Showing ${detail.validationErrors.length} sample validation issues from this import.`
                        : "All records passed schema and programme validation."}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => handleDownloadErrors(detail)}>
                    <Download aria-hidden="true" />
                    Download Error Report
                  </Button>
                </div>

                {detail.validationErrors.length > 0 ? (
                  <div className="mt-3 overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[520px] text-sm">
                      <thead>
                        <tr className="border-b bg-muted/60">
                          <th
                            scope="col"
                            className="h-9 px-3 text-left text-xs font-semibold text-muted-foreground"
                          >
                            Row Number
                          </th>
                          <th
                            scope="col"
                            className="h-9 px-3 text-left text-xs font-semibold text-muted-foreground"
                          >
                            Field
                          </th>
                          <th
                            scope="col"
                            className="h-9 px-3 text-left text-xs font-semibold text-muted-foreground"
                          >
                            Error Description
                          </th>
                          <th
                            scope="col"
                            className="h-9 px-3 text-left text-xs font-semibold text-muted-foreground"
                          >
                            Suggested Correction
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.validationErrors.map((err, index) => (
                          <tr
                            key={`${err.row}-${err.field}-${index}`}
                            className="border-b last:border-b-0"
                          >
                            <td className="px-3 py-2.5 font-semibold tabular-nums">#{err.row}</td>
                            <td className="px-3 py-2.5 whitespace-nowrap font-medium">
                              {err.field}
                            </td>
                            <td className="px-3 py-2.5 text-primary">{err.description}</td>
                            <td className="px-3 py-2.5 text-xs text-muted-foreground">
                              {err.suggestion}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center gap-3 rounded-lg bg-success-soft p-4 text-sm text-success">
                    <CheckCircle2 className="size-5 shrink-0" aria-hidden="true" />
                    <span className="font-medium">No validation errors found for this upload.</span>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
