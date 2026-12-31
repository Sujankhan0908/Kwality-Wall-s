import {
  CheckCircle2,
  Download,
  Eye,
  FileSpreadsheet,
  Gift,
  MoreHorizontal,
  PauseCircle,
  Pencil,
  Plus,
  Power,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { useMemo, useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { toast } from "sonner";

import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { Segmented } from "@/shared/components/segmented";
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
import { downloadCsv } from "@/lib/export";
import {
  formatDisplayDate,
  formatNumber,
  formatScoopRate,
  maskVoucherCode,
  percent,
  scoopsToRupees,
} from "@/lib/format";
import {
  REWARD_CATEGORIES,
  type Reward,
  type RewardCategory,
  type RewardStatus,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import {
  applyParsedRewardsUpload,
  applyParsedVoucherCodesUpload,
  downloadRewardsTemplate,
  downloadVoucherCodesTemplate,
  parseRewardsUploadBuffer,
  parseVoucherCodesUploadBuffer,
  type RewardsUploadParseResult,
  type VoucherCodesUploadParseResult,
} from "@/lib/upload-parser";
import { cn } from "@/lib/utils";

const title = "Rewards Catalogue";
const subtitle = "Manage the rewards available to Scoop Club members.";

const statusTone: Record<RewardStatus, Tone> = {
  Active: "success",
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

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function generateRewardId(existing: Reward[]): string {
  const maxNum = existing.reduce((max, item) => {
    const match = /^RW-(\d+)$/i.exec(item.id.trim());
    const num = match ? Number(match[1]) : 0;
    return num > max ? num : max;
  }, 100);
  return `RW-${maxNum + 1}`;
}

interface RewardDraft {
  mode: "add" | "edit";
  originalId: string | null;
  id: string;
  name: string;
  description: string;
  category: RewardCategory;
  scoops: string;
  stock: string;
  status: RewardStatus;
}

export function RewardsPage() {
  const { rewards, setRewards, voucherCodes, setVoucherCodes, settings, setSettings, setUploads } =
    useStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [detailId, setDetailId] = useState<string | null>(null);
  const [draft, setDraft] = useState<RewardDraft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [statusConfirmReward, setStatusConfirmReward] = useState<Reward | null>(null);

  const [codeUploadReward, setCodeUploadReward] = useState<Reward | null>(null);
  const [codeUploadStep, setCodeUploadStep] = useState<1 | 2 | 3>(1);
  const [codeFile, setCodeFile] = useState<File | null>(null);
  const [codeParseResult, setCodeParseResult] = useState<VoucherCodesUploadParseResult | null>(
    null,
  );
  const [codeFileError, setCodeFileError] = useState<string | null>(null);
  const [codeDragging, setCodeDragging] = useState(false);
  const [codeImportSummary, setCodeImportSummary] = useState<{
    added: number;
    skipped: number;
    fileName: string;
  } | null>(null);
  const codeFileInputRef = useRef<HTMLInputElement | null>(null);

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadStep, setUploadStep] = useState<1 | 2 | 3>(1);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parseResult, setParseResult] = useState<RewardsUploadParseResult | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    added: number;
    updated: number;
    skipped: number;
    fileName: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalRewards = rewards.length;
  const activeRewards = rewards.filter((r) => r.status === "Active").length;
  const inactiveRewards = rewards.filter((r) => r.status === "Inactive").length;
  const totalRedemptions = rewards.reduce((sum, r) => sum + r.redeemed, 0);
  const totalScoopsRedeemed = rewards.reduce((sum, r) => sum + r.redeemed * r.scoops, 0);

  const filteredRewards = useMemo(() => {
    return rewards.filter((r) => {
      if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      return true;
    });
  }, [rewards, categoryFilter, statusFilter]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || categoryFilter !== "all" || statusFilter !== "all";

  const clearFilters = () => {
    setSearchQuery("");
    setCategoryFilter("all");
    setStatusFilter("all");
  };

  const detailReward = rewards.find((r) => r.id === detailId) ?? null;

  const detailVoucherStats = useMemo(() => {
    if (!detailReward || detailReward.category !== "Voucher") return null;
    const today = todayIso();
    const in30DaysDate = new Date(`${today}T00:00:00Z`);
    in30DaysDate.setUTCDate(in30DaysDate.getUTCDate() + 30);
    const in30DaysIso = in30DaysDate.toISOString().slice(0, 10);

    const matching = voucherCodes.filter((vc) => vc.rewardId === detailReward.id);
    const used = matching.filter((vc) => vc.status === "Used").length;
    const unusedList = matching.filter((vc) => vc.status === "Unused");
    const expiringIn30 = unusedList.filter(
      (vc) => vc.expiryDate !== null && vc.expiryDate >= today && vc.expiryDate <= in30DaysIso,
    ).length;
    const lastTen = [...matching].slice(-10).reverse();
    return {
      loaded: matching.length,
      used,
      unused: unusedList.length,
      expiringIn30,
      lastTen,
    };
  }, [detailReward, voucherCodes]);

  const resetCodeUploadDialog = () => {
    setCodeUploadStep(1);
    setCodeFile(null);
    setCodeParseResult(null);
    setCodeFileError(null);
    setCodeDragging(false);
    setCodeImportSummary(null);
    if (codeFileInputRef.current) codeFileInputRef.current.value = "";
  };

  const handleOpenCodeUpload = (reward: Reward) => {
    resetCodeUploadDialog();
    setCodeUploadReward(reward);
  };

  const handleSelectCodeFile = async (file: File | null) => {
    if (!file) return;
    const error = validateUploadFile(file);
    if (error) {
      setCodeFile(null);
      setCodeParseResult(null);
      setCodeFileError(error);
      if (codeFileInputRef.current) codeFileInputRef.current.value = "";
      toast.error(error);
      return;
    }
    setCodeFileError(null);
    setCodeFile(file);
    try {
      const buffer = await file.arrayBuffer();
      const parsed = parseVoucherCodesUploadBuffer(buffer, voucherCodes);
      setCodeParseResult(parsed);
      if (parsed.missingColumns.length > 0) {
        setCodeFileError(`Missing required columns: ${parsed.missingColumns.join(", ")}`);
      }
      setCodeUploadStep(2);
    } catch {
      setCodeParseResult(null);
      setCodeFileError(
        "Could not read this file. Please ensure it is a valid .xlsx, .xls, or .csv.",
      );
    }
  };

  const downloadCodeErrorReport = () => {
    if (!codeParseResult || codeParseResult.errors.length === 0) return;
    downloadCsv(
      `voucher-code-errors-${Date.now()}`,
      ["Row", "Field", "Error", "Suggestion"],
      codeParseResult.errors.map((err) => [err.row, err.field, err.description, err.suggestion]),
    );
    toast.success("Error report downloaded.");
  };

  const handleConfirmCodeImport = () => {
    if (!codeFile || !codeParseResult || !codeUploadReward) return;
    const stamp = formatNowLabel();
    const { nextVoucherCodes, uploadRecord, addedCount } = applyParsedVoucherCodesUpload({
      parseResult: codeParseResult,
      reward: codeUploadReward,
      fileName: codeFile.name,
      fileSizeLabel: formatFileSize(codeFile.size),
      uploadedBy: settings.adminName,
      dateLabel: stamp,
      voucherCodes,
    });

    setVoucherCodes(nextVoucherCodes);
    setUploads((prev) => [uploadRecord, ...prev]);

    const skippedCount = Math.max(0, codeParseResult.totalRows - codeParseResult.validRows.length);
    setSettings((prev) => ({
      ...prev,
      lastConfigUpdate: stamp,
      auditLog: [
        {
          id: `CFG-${105 + prev.auditLog.length}`,
          action: `Uploaded ${formatNumber(addedCount)} voucher code(s) for ${codeUploadReward.name} from ${codeFile.name}`,
          section: "Rewards Catalogue",
          actor: prev.adminName,
          timestamp: stamp,
        },
        ...prev.auditLog,
      ].slice(0, 12),
    }));

    setCodeImportSummary({
      added: addedCount,
      skipped: skippedCount,
      fileName: codeFile.name,
    });
    setCodeUploadStep(3);
    toast.success(`${formatNumber(addedCount)} codes added`);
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
      const parsed = parseRewardsUploadBuffer(buffer, rewards);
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
      `rewards-upload-errors-${Date.now()}`,
      ["Row", "Field", "Error", "Suggestion"],
      parseResult.errors.map((err) => [err.row, err.field, err.description, err.suggestion]),
    );
    toast.success("Error report downloaded.");
  };

  const handleConfirmImport = () => {
    if (!selectedFile || !parseResult) return;
    const stamp = formatNowLabel();
    const { nextRewards, uploadRecord, addedCount, updatedCount } = applyParsedRewardsUpload({
      parseResult,
      fileName: selectedFile.name,
      fileSizeLabel: formatFileSize(selectedFile.size),
      uploadedBy: settings.adminName,
      dateLabel: stamp,
      rewards,
    });

    setRewards(nextRewards);
    setUploads((prev) => [uploadRecord, ...prev]);

    const skippedCount = Math.max(0, parseResult.totalRows - parseResult.validRows.length);
    setSettings((prev) => ({
      ...prev,
      lastConfigUpdate: stamp,
      auditLog: [
        {
          id: `CFG-${105 + prev.auditLog.length}`,
          action: `Uploaded rewards from ${selectedFile.name}: ${addedCount} added, ${updatedCount} updated, ${parseResult.errors.length} error(s)`,
          section: "Rewards Catalogue",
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

  const openAddDialog = () => {
    setDraftError(null);
    setDraft({
      mode: "add",
      originalId: null,
      id: generateRewardId(rewards),
      name: "",
      description: "",
      category: "Voucher",
      scoops: "",
      stock: "",
      status: "Active",
    });
  };

  const openEditDialog = (reward: Reward) => {
    setDraftError(null);
    setDraft({
      mode: "edit",
      originalId: reward.id,
      id: reward.id,
      name: reward.name,
      description: reward.description,
      category: reward.category,
      scoops: String(reward.scoops),
      stock: String(reward.stock),
      status: reward.status,
    });
  };

  const saveRewardDraft = () => {
    if (!draft) return;
    const trimmedName = draft.name.trim();
    const trimmedId = draft.id.trim().toUpperCase();
    const trimmedDesc = draft.description.trim();
    const scoopsNum = Math.round(Number(draft.scoops));
    const stockNum = Math.round(Number(draft.stock));

    if (trimmedName.length < 2) {
      setDraftError("Reward name is required (at least 2 characters).");
      return;
    }
    if (trimmedId.length < 3) {
      setDraftError("Reward ID is required (at least 3 characters).");
      return;
    }
    if (rewards.some((r) => r.id.toUpperCase() === trimmedId && r.id !== draft.originalId)) {
      setDraftError(`Reward ID "${trimmedId}" is already in use. Please enter a unique ID.`);
      return;
    }
    if (trimmedDesc.length < 5) {
      setDraftError("Please enter a short description for this reward.");
      return;
    }
    if (!Number.isFinite(scoopsNum) || scoopsNum <= 0) {
      setDraftError("Scoops price must be greater than zero.");
      return;
    }
    const isVoucher = draft.category === "Voucher";
    if (!isVoucher && (!Number.isFinite(stockNum) || stockNum < 0 || draft.stock.trim() === "")) {
      setDraftError("Available quantity cannot be negative.");
      return;
    }

    const today = todayIso();

    if (draft.mode === "add") {
      const created: Reward = {
        id: trimmedId,
        name: trimmedName,
        description: trimmedDesc,
        category: draft.category,
        scoops: scoopsNum,
        stock: isVoucher ? 0 : stockNum,
        redeemed: 0,
        status: draft.status,
        imageUrl: "",
        createdAt: today,
        updatedAt: today,
      };
      setRewards((prev) => [created, ...prev]);
      toast.success(`"${trimmedName}" added to the Rewards Catalogue.`);
    } else {
      setRewards((prev) =>
        prev.map((r) =>
          r.id === draft.originalId
            ? {
                ...r,
                id: trimmedId,
                name: trimmedName,
                description: trimmedDesc,
                category: draft.category,
                scoops: scoopsNum,
                stock: isVoucher ? r.stock : stockNum,
                status: draft.status,
                updatedAt: today,
              }
            : r,
        ),
      );
      if (detailId === draft.originalId) setDetailId(trimmedId);
      toast.success(`"${trimmedName}" updated.`);
    }

    setDraft(null);
    setDraftError(null);
  };

  const handleConfirmStatusToggle = () => {
    if (!statusConfirmReward) return;
    const nextStatus: RewardStatus =
      statusConfirmReward.status === "Active" ? "Inactive" : "Active";
    const today = todayIso();
    setRewards((prev) =>
      prev.map((r) =>
        r.id === statusConfirmReward.id ? { ...r, status: nextStatus, updatedAt: today } : r,
      ),
    );
    toast.success(`"${statusConfirmReward.name}" is now ${nextStatus}.`);
    setStatusConfirmReward(null);
  };

  const columns: Column<Reward>[] = [
    {
      key: "name",
      header: "Reward Name",
      sortValue: (r) => r.name,
      className: "min-w-[230px]",
      cell: (r) => (
        <div className="min-w-0">
          <p className="truncate font-semibold">{r.name}</p>
          <p className="truncate text-xs text-muted-foreground max-w-[280px]">{r.description}</p>
        </div>
      ),
    },
    {
      key: "id",
      header: "Reward ID",
      sortValue: (r) => r.id,
      className: "whitespace-nowrap font-mono text-xs font-semibold",
      cell: (r) => r.id,
    },
    {
      key: "category",
      header: "Type",
      sortValue: (r) => r.category,
      className: "whitespace-nowrap",
      cell: (r) => (
        <StatusBadge tone="neutral" dot={false}>
          {r.category}
        </StatusBadge>
      ),
    },
    {
      key: "scoops",
      header: "Scoops Price",
      align: "right",
      sortValue: (r) => r.scoops,
      className: "whitespace-nowrap",
      cell: (r) => (
        <div>
          <p className="font-semibold tabular-nums">{formatNumber(r.scoops)}</p>
          <p className="text-xs text-muted-foreground">
            ₹{formatNumber(scoopsToRupees(r.scoops, settings.scoopsPerRupee))}
          </p>
        </div>
      ),
    },
    {
      key: "stock",
      header: "Availability",
      align: "right",
      sortValue: (r) => r.stock,
      className: "whitespace-nowrap",
      cell: (r) => {
        const isVoucher = r.category === "Voucher";
        const outOfStock = r.stock === 0;
        const lowCodes = isVoucher && r.stock < 50;
        const lowGiftStock = !isVoucher && r.stock > 0 && r.stock <= 25;
        return (
          <div className="flex flex-col items-end gap-0.5">
            <p
              className={cn(
                "font-semibold tabular-nums",
                outOfStock && "text-primary",
                (lowCodes || lowGiftStock) && !outOfStock && "text-warning",
              )}
            >
              {formatNumber(r.stock)}
            </p>
            {lowCodes ? (
              <StatusBadge tone="warning" dot={false}>
                Low codes
              </StatusBadge>
            ) : outOfStock ? (
              <p className="text-[11px] font-medium text-primary">Out of stock</p>
            ) : lowGiftStock ? (
              <p className="text-[11px] font-medium text-warning">Low stock · units</p>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                {isVoucher ? "Codes available" : "Units in stock"}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "redeemed",
      header: "Total Redeemed",
      align: "right",
      sortValue: (r) => r.redeemed,
      className: "whitespace-nowrap",
      cell: (r) => formatNumber(r.redeemed),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      className: "whitespace-nowrap",
      cell: (r) => <StatusBadge tone={statusTone[r.status]}>{r.status}</StatusBadge>,
    },
    {
      key: "updatedAt",
      header: "Last Updated",
      sortValue: (r) => r.updatedAt,
      className: "whitespace-nowrap text-muted-foreground",
      cell: (r) => formatDisplayDate(r.updatedAt),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      cell: (r) => (
        <div onClick={(event) => event.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Actions for ${r.name}`}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setDetailId(r.id)}>
                <Eye aria-hidden="true" />
                View Details
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => openEditDialog(r)}>
                <Pencil aria-hidden="true" />
                Edit Reward
              </DropdownMenuItem>
              {r.category === "Voucher" ? (
                <DropdownMenuItem onSelect={() => handleOpenCodeUpload(r)}>
                  <Upload aria-hidden="true" />
                  Upload codes
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => setStatusConfirmReward(r)}>
                <Power aria-hidden="true" />
                {r.status === "Active" ? "Deactivate" : "Activate"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={title} description={subtitle}>
        <Button variant="outline" onClick={handleOpenUpload} className="w-full sm:w-auto">
          <Upload aria-hidden="true" />
          Upload rewards
        </Button>
        <Button onClick={openAddDialog} className="w-full sm:w-auto">
          <Plus aria-hidden="true" />
          Add New Reward
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Gift}
          tone="neutral"
          label="Total Rewards"
          value={formatNumber(totalRewards)}
          hint={`Across ${REWARD_CATEGORIES.length} reward types`}
        />
        <KpiCard
          icon={CheckCircle2}
          tone="success"
          label="Active Rewards"
          value={formatNumber(activeRewards)}
          hint={`${percent(activeRewards, totalRewards)}% visible to members`}
        />
        <KpiCard
          icon={PauseCircle}
          tone="warning"
          label="Inactive Rewards"
          value={formatNumber(inactiveRewards)}
          hint={inactiveRewards > 0 ? "Hidden from members" : "All rewards currently active"}
        />
        <KpiCard
          icon={TrendingUp}
          tone="info"
          label="Total Reward Redemptions"
          value={formatNumber(totalRedemptions)}
          hint={`${formatNumber(totalScoopsRedeemed)} Scoops redeemed total`}
        />
      </div>

      <SectionCard
        className="mt-6 [&_.overflow-x-auto]:pb-1 [&_.overflow-x-auto]:[scrollbar-width:thin]"
        title="Rewards catalogue"
        description="Click any reward row to view details, or use Actions to edit or change availability status."
      >
        <DataTable
          data={filteredRewards}
          columns={columns}
          rowKey={(r) => r.id}
          searchText={(r) => `${r.name} ${r.id} ${r.category}`}
          searchPlaceholder="Search by reward name or ID"
          query={searchQuery}
          onQueryChange={setSearchQuery}
          onRowClick={(r) => setDetailId(r.id)}
          initialSort={{ key: "redeemed", dir: "desc" }}
          exportName="scoop-club-rewards-catalogue"
          emptyMessage="No rewards match your current search or filters."
          toolbar={
            <>
              <FilterSelect
                label="Type"
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: "all", label: "All types" },
                  ...REWARD_CATEGORIES.map((c) => ({ value: c, label: c })),
                ]}
                className="w-full sm:w-[165px]"
              />
              <FilterSelect
                label="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                options={[
                  { value: "all", label: "All statuses" },
                  { value: "Active", label: "Active" },
                  { value: "Inactive", label: "Inactive" },
                ]}
                className="w-full sm:w-[145px]"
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

      {/* Add / Edit Reward Dialog */}
      <Dialog open={Boolean(draft)} onOpenChange={(open) => (open ? undefined : setDraft(null))}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{draft?.mode === "edit" ? "Edit Reward" : "Add New Reward"}</DialogTitle>
            <DialogDescription>
              {draft?.mode === "edit"
                ? "Update reward details, Scoops price, availability, or status."
                : "Demo mode: new rewards are saved to the in-memory catalogue."}
            </DialogDescription>
          </DialogHeader>

          {draft ? (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="reward-name">Reward Name</Label>
                  <Input
                    id="reward-name"
                    maxLength={80}
                    value={draft.name}
                    onChange={(e) => {
                      setDraft({ ...draft, name: e.target.value });
                      setDraftError(null);
                    }}
                    placeholder="e.g. Amazon Pay Gift Voucher ₹1,000"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reward-id">Reward ID</Label>
                  <Input
                    id="reward-id"
                    maxLength={16}
                    value={draft.id}
                    onChange={(e) => {
                      setDraft({ ...draft, id: e.target.value });
                      setDraftError(null);
                    }}
                    placeholder="RW-115"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reward-category">Type</Label>
                  <Select
                    value={draft.category}
                    onValueChange={(value) =>
                      setDraft({ ...draft, category: value as RewardCategory })
                    }
                  >
                    <SelectTrigger id="reward-category">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {REWARD_CATEGORIES.map((category) => (
                        <SelectItem key={category} value={category}>
                          {category}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="reward-desc">Description</Label>
                  <Textarea
                    id="reward-desc"
                    rows={2}
                    maxLength={240}
                    value={draft.description}
                    onChange={(e) => {
                      setDraft({ ...draft, description: e.target.value });
                      setDraftError(null);
                    }}
                    placeholder="Brief description of the reward and redemption terms"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reward-scoops">Scoops Price</Label>
                  <Input
                    id="reward-scoops"
                    type="number"
                    min={1}
                    step={1}
                    value={draft.scoops}
                    onChange={(e) => {
                      setDraft({ ...draft, scoops: e.target.value });
                      setDraftError(null);
                    }}
                    placeholder="1000"
                  />
                  {Number(draft.scoops) > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Rupee equivalent: ₹
                      {formatNumber(scoopsToRupees(Number(draft.scoops), settings.scoopsPerRupee))}{" "}
                      ({formatScoopRate(settings.scoopsPerRupee)})
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reward-stock">
                    {draft.category === "Voucher" ? "Codes Available" : "Stock (Units)"}
                  </Label>
                  {draft.category === "Voucher" ? (
                    <div className="rounded-md border bg-muted/30 px-3 py-2 text-xs text-muted-foreground">
                      Calculated from uploaded unused codes (
                      <span className="font-semibold text-foreground tabular-nums">
                        {draft.mode === "edit" ? formatNumber(Number(draft.stock) || 0) : 0}
                      </span>{" "}
                      unused)
                    </div>
                  ) : (
                    <Input
                      id="reward-stock"
                      type="number"
                      min={0}
                      step={1}
                      value={draft.stock}
                      onChange={(e) => {
                        setDraft({ ...draft, stock: e.target.value });
                        setDraftError(null);
                      }}
                      placeholder="100"
                    />
                  )}
                </div>

                <div className="space-y-2 sm:col-span-2">
                  <Label>Status</Label>
                  <div>
                    <Segmented
                      label="Reward status"
                      value={draft.status}
                      onChange={(value) => setDraft({ ...draft, status: value })}
                      options={[
                        { value: "Active", label: "Active" },
                        { value: "Inactive", label: "Inactive" },
                      ]}
                    />
                  </div>
                </div>
              </div>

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

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDraft(null)}>
              Cancel
            </Button>
            <Button type="button" onClick={saveRewardDraft}>
              {draft?.mode === "edit" ? "Save Changes" : "Add Reward"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reward Details Dialog (essential information) */}
      <Dialog
        open={Boolean(detailReward)}
        onOpenChange={(open) => (open ? undefined : setDetailId(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          {detailReward ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle className="leading-snug">{detailReward.name}</DialogTitle>
                  <StatusBadge tone={statusTone[detailReward.status]}>
                    {detailReward.status}
                  </StatusBadge>
                  {detailReward.category === "Voucher" && detailReward.stock < 50 ? (
                    <StatusBadge tone="warning" dot={false}>
                      Low codes
                    </StatusBadge>
                  ) : null}
                </div>
                <DialogDescription>
                  <span className="font-mono font-semibold">{detailReward.id}</span> ·{" "}
                  {detailReward.category}
                </DialogDescription>
              </DialogHeader>

              <p className="mt-2 text-sm text-muted-foreground">{detailReward.description}</p>

              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Scoops Price</dt>
                  <dd className="mt-1 text-base font-bold tabular-nums">
                    {formatNumber(detailReward.scoops)}
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Rupee Equivalent</dt>
                  <dd className="mt-1 text-base font-bold text-success tabular-nums">
                    ₹{formatNumber(scoopsToRupees(detailReward.scoops, settings.scoopsPerRupee))}
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Availability</dt>
                  <dd
                    className={cn(
                      "mt-1 text-base font-bold tabular-nums",
                      detailReward.stock === 0 && "text-primary",
                    )}
                  >
                    {detailReward.stock === 0
                      ? "Out of stock"
                      : `${formatNumber(detailReward.stock)} ${detailReward.category === "Voucher" ? "codes available" : "units"}`}
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Total Redeemed</dt>
                  <dd className="mt-1 text-base font-bold tabular-nums">
                    {formatNumber(detailReward.redeemed)}
                  </dd>
                </div>
                <div className="col-span-2 rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Last Updated</dt>
                  <dd className="mt-1 text-xs font-medium">
                    {formatDisplayDate(detailReward.updatedAt)}
                  </dd>
                </div>
              </dl>

              {detailVoucherStats ? (
                <div className="mt-4 space-y-3 border-t pt-4">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Voucher Code Inventory
                    </h4>
                  </div>

                  <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-lg border p-2.5 text-center">
                      <dt className="text-[11px] text-muted-foreground">Loaded</dt>
                      <dd className="mt-0.5 text-sm font-bold tabular-nums">
                        {formatNumber(detailVoucherStats.loaded)}
                      </dd>
                    </div>
                    <div className="rounded-lg border p-2.5 text-center">
                      <dt className="text-[11px] text-muted-foreground">Used</dt>
                      <dd className="mt-0.5 text-sm font-bold tabular-nums">
                        {formatNumber(detailVoucherStats.used)}
                      </dd>
                    </div>
                    <div className="rounded-lg border p-2.5 text-center">
                      <dt className="text-[11px] text-muted-foreground">Unused</dt>
                      <dd className="mt-0.5 text-sm font-bold tabular-nums text-success">
                        {formatNumber(detailVoucherStats.unused)}
                      </dd>
                    </div>
                    <div className="rounded-lg border p-2.5 text-center">
                      <dt className="text-[11px] text-muted-foreground">Expiring (30d)</dt>
                      <dd className="mt-0.5 text-sm font-bold tabular-nums text-warning">
                        {formatNumber(detailVoucherStats.expiringIn30)}
                      </dd>
                    </div>
                  </dl>

                  {detailVoucherStats.lastTen.length > 0 ? (
                    <div className="rounded-lg border">
                      <div className="border-b bg-muted/40 px-3 py-1.5 text-[11px] font-semibold text-muted-foreground">
                        Last {detailVoucherStats.lastTen.length} codes (masked)
                      </div>
                      <ul className="divide-y text-xs">
                        {detailVoucherStats.lastTen.map((vc) => (
                          <li
                            key={vc.id}
                            className="flex items-center justify-between gap-2 px-3 py-1.5"
                          >
                            <span className="font-mono font-medium">
                              {maskVoucherCode(vc.code)}
                            </span>
                            <div className="flex items-center gap-2">
                              {vc.expiryDate ? (
                                <span className="text-[11px] text-muted-foreground">
                                  Exp {formatDisplayDate(vc.expiryDate)}
                                </span>
                              ) : null}
                              <StatusBadge
                                tone={vc.status === "Unused" ? "success" : "neutral"}
                                dot={false}
                              >
                                {vc.status}
                              </StatusBadge>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">No voucher codes uploaded yet.</p>
                  )}

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => handleOpenCodeUpload(detailReward)}
                    >
                      <Upload aria-hidden="true" />
                      Upload codes
                    </Button>
                  </DialogFooter>
                </div>
              ) : null}
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Upload Voucher Codes Dialog */}
      <Dialog
        open={Boolean(codeUploadReward)}
        onOpenChange={(open) => {
          if (!open) {
            setCodeUploadReward(null);
            resetCodeUploadDialog();
          }
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Upload codes{codeUploadReward ? ` — ${codeUploadReward.name}` : ""}
            </DialogTitle>
            <DialogDescription>
              Step {codeUploadStep} of 3 ·{" "}
              {codeUploadStep === 1
                ? "Choose a .csv, .xlsx, or .xls file."
                : codeUploadStep === 2
                  ? "Review validation preview before importing."
                  : "Import summary."}
            </DialogDescription>
          </DialogHeader>

          {codeUploadStep === 1 ? (
            <div className="space-y-4 py-1">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>Columns: code (required), expiry date (optional)</span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => downloadVoucherCodesTemplate()}
                >
                  <Download className="mr-1 size-3.5" aria-hidden="true" />
                  Download template
                </Button>
              </div>

              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  setCodeDragging(true);
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setCodeDragging(false);
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  setCodeDragging(false);
                  const file = event.dataTransfer.files?.[0] ?? null;
                  void handleSelectCodeFile(file);
                }}
                className={cn(
                  "flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors",
                  codeDragging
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
                  onClick={() => codeFileInputRef.current?.click()}
                >
                  Browse Files
                </Button>
                <input
                  ref={codeFileInputRef}
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(event) => {
                    const file = event.target.files?.[0] ?? null;
                    void handleSelectCodeFile(file);
                  }}
                  className="hidden"
                  aria-label="Choose voucher codes upload file"
                />
              </div>

              {codeFileError ? (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                  {codeFileError}
                </p>
              ) : null}
            </div>
          ) : null}

          {codeUploadStep === 2 && codeParseResult && codeFile ? (
            <div className="space-y-4 py-1">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-3 py-2 text-xs">
                <div className="flex items-center gap-2 font-medium">
                  <FileSpreadsheet className="size-4 text-primary" aria-hidden="true" />
                  <span>{codeFile.name}</span>
                  <span className="text-muted-foreground">({formatFileSize(codeFile.size)})</span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs"
                  onClick={resetCodeUploadDialog}
                >
                  <X className="mr-1 size-3.5" aria-hidden="true" />
                  Change file
                </Button>
              </div>

              {codeFileError ? (
                <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
                  {codeFileError}
                </p>
              ) : null}

              <div className="grid grid-cols-3 gap-2.5">
                {[
                  { label: "Total rows", value: codeParseResult.totalRows },
                  { label: "Valid codes", value: codeParseResult.validRows.length },
                  { label: "Errors", value: codeParseResult.errors.length },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-lg border p-2.5 text-center">
                    <p className="text-[11px] font-medium text-muted-foreground">{stat.label}</p>
                    <p className="mt-0.5 text-lg font-bold tabular-nums">
                      {formatNumber(stat.value)}
                    </p>
                  </div>
                ))}
              </div>

              {codeParseResult.previewRows.length > 0 ? (
                <div className="max-h-60 overflow-y-auto rounded-lg border">
                  <table className="w-full text-xs">
                    <thead className="sticky top-0 border-b bg-muted">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold">Row</th>
                        <th className="px-3 py-2 text-left font-semibold">Code (masked)</th>
                        <th className="px-3 py-2 text-left font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {codeParseResult.previewRows.slice(0, 50).map((row) => (
                        <tr key={row.rowNumber}>
                          <td className="px-3 py-2 tabular-nums text-muted-foreground">
                            {row.rowNumber}
                          </td>
                          <td className="px-3 py-2 font-mono font-medium">{row.summary}</td>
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
                  <Button type="button" variant="outline" onClick={() => setCodeUploadStep(1)}>
                    Back
                  </Button>
                  {codeParseResult.errors.length > 0 ? (
                    <Button type="button" variant="outline" onClick={downloadCodeErrorReport}>
                      <Download aria-hidden="true" />
                      Download error report
                    </Button>
                  ) : null}
                </div>
                <Button
                  type="button"
                  disabled={codeParseResult.validRows.length === 0}
                  onClick={handleConfirmCodeImport}
                >
                  Confirm &amp; Import ({formatNumber(codeParseResult.validRows.length)})
                </Button>
              </DialogFooter>
            </div>
          ) : null}

          {codeUploadStep === 3 && codeImportSummary ? (
            <div className="space-y-4 py-2">
              <div className="flex items-start gap-3 rounded-xl border bg-success-soft p-4 text-success">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold">
                    {formatNumber(codeImportSummary.added)} codes added
                  </p>
                  <p className="mt-0.5 text-xs">
                    {codeImportSummary.skipped > 0
                      ? `${formatNumber(codeImportSummary.skipped)} skipped · `
                      : ""}
                    Imported from {codeImportSummary.fileName} and logged to Data Uploads &amp;
                    Settings audit log.
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  onClick={() => {
                    setCodeUploadReward(null);
                    resetCodeUploadDialog();
                  }}
                >
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Bulk Upload Rewards Dialog */}
      <Dialog
        open={uploadOpen}
        onOpenChange={(open) => {
          setUploadOpen(open);
          if (!open) resetUploadDialog();
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Upload rewards</DialogTitle>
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
                  Columns: reward ID (optional), name, description, type, Scoops price, stock,
                  status
                </span>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs"
                  onClick={() => downloadRewardsTemplate()}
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
                  aria-label="Choose rewards upload file"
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
                  { label: "New rewards", value: parseResult.newRewardsCount },
                  { label: "Updated rewards", value: parseResult.updatedRewardsCount },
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
                        <th className="px-3 py-2 text-left font-semibold">Reward</th>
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

      {/* Activate / Deactivate Confirmation */}
      <AlertDialog
        open={Boolean(statusConfirmReward)}
        onOpenChange={(open) => (open ? undefined : setStatusConfirmReward(null))}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusConfirmReward?.status === "Active" ? "Deactivate reward?" : "Activate reward?"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusConfirmReward?.status === "Active"
                ? `"${statusConfirmReward.name}" will be marked Inactive and hidden from Scoop Club members, while remaining visible in this catalogue.`
                : `"${statusConfirmReward?.name}" will be marked Active and made available to Scoop Club members.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmStatusToggle}>
              {statusConfirmReward?.status === "Active" ? "Deactivate" : "Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
