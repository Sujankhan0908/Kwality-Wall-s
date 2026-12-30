import {
  CheckCircle2,
  Eye,
  Gift,
  MoreHorizontal,
  PauseCircle,
  Pencil,
  Plus,
  Power,
  TrendingUp,
} from "lucide-react";
import { useMemo, useState } from "react";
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
import { formatNumber, formatScoopRate, percent, scoopsToRupees } from "@/lib/format";
import {
  REWARD_CATEGORIES,
  type Reward,
  type RewardCategory,
  type RewardStatus,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const title = "Rewards Catalogue";
const subtitle = "Manage the rewards available to Scoop Club members.";

const statusTone: Record<RewardStatus, Tone> = {
  Active: "success",
  Inactive: "neutral",
};

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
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
  const { rewards, setRewards, settings } = useStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  const [detailId, setDetailId] = useState<string | null>(null);
  const [draft, setDraft] = useState<RewardDraft | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [statusConfirmReward, setStatusConfirmReward] = useState<Reward | null>(null);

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

  const openAddDialog = () => {
    setDraftError(null);
    setDraft({
      mode: "add",
      originalId: null,
      id: generateRewardId(rewards),
      name: "",
      description: "",
      category: "Vouchers",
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
    if (!Number.isFinite(stockNum) || stockNum < 0 || draft.stock.trim() === "") {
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
        stock: stockNum,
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
                stock: stockNum,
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
      header: "Category",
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
        const outOfStock = r.stock === 0;
        const lowStock = r.stock > 0 && r.stock <= 25;
        return (
          <div>
            <p
              className={cn(
                "font-semibold tabular-nums",
                outOfStock && "text-primary",
                lowStock && "text-warning",
              )}
            >
              {formatNumber(r.stock)}
            </p>
            {outOfStock ? (
              <p className="text-[11px] font-medium text-primary">Out of stock</p>
            ) : lowStock ? (
              <p className="text-[11px] font-medium text-warning">Low stock</p>
            ) : (
              <p className="text-[11px] text-muted-foreground">Available</p>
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
          hint={`Across ${REWARD_CATEGORIES.length} catalogue categories`}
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
                label="Category"
                value={categoryFilter}
                onChange={setCategoryFilter}
                options={[
                  { value: "all", label: "All categories" },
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
                  <Label htmlFor="reward-category">Category</Label>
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
                  <Label htmlFor="reward-stock">Availability (Stock)</Label>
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
                      : `${formatNumber(detailReward.stock)} available`}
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
            </>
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
