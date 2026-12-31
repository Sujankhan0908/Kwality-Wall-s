import { Eye, Gift, History, PackageCheck, Pencil, Receipt, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { DataTable, type Column } from "@/shared/components/data-table";
import { FilterSelect } from "@/shared/components/filter-select";
import { KpiCard } from "@/shared/components/kpi-card";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { StatusBadge, type Tone } from "@/shared/components/status-badge";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDisplayDate, formatNumber, maskVoucherCode } from "@/lib/format";
import {
  calculateTdsScoops,
  GIFT_STATUSES,
  type GiftStatus,
  type PhysicalGiftRedemption,
  type VoucherRedemption,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";

const title = "Redemptions";
const description = "Voucher issue log, physical gift orders, tracking numbers and TDS.";

const giftStatusTone: Record<GiftStatus, Tone> = {
  Placed: "neutral",
  Packed: "warning",
  Shipped: "info",
  Delivered: "success",
};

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

export function RedemptionsPage() {
  const {
    voucherRedemptions,
    physicalGifts,
    setPhysicalGifts,
    redemptionAudit,
    setRedemptionAudit,
    settings,
  } = useStore();

  const [giftStatusFilter, setGiftStatusFilter] = useState("all");
  const [detailGift, setDetailGift] = useState<PhysicalGiftRedemption | null>(null);
  const [editingGift, setEditingGift] = useState<PhysicalGiftRedemption | null>(null);
  const [draftStatus, setDraftStatus] = useState<GiftStatus>("Placed");
  const [draftTracking, setDraftTracking] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const tdsPercent = settings.tdsPercent;

  // Recalculate TDS dynamically from shared settings.tdsPercent
  const voucherRows = useMemo(
    () =>
      voucherRedemptions.map((v) => {
        const tds = calculateTdsScoops(v.baseScoops, tdsPercent);
        return { ...v, tdsScoops: tds, totalScoopsDeducted: v.baseScoops + tds };
      }),
    [voucherRedemptions, tdsPercent],
  );

  const giftRows = useMemo(
    () =>
      physicalGifts
        .map((g) => {
          const tds = calculateTdsScoops(g.baseScoops, tdsPercent);
          return { ...g, tdsScoops: tds, totalScoopsDeducted: g.baseScoops + tds };
        })
        .filter((g) => giftStatusFilter === "all" || g.status === giftStatusFilter),
    [physicalGifts, giftStatusFilter, tdsPercent],
  );

  const totalVouchers = voucherRows.length;
  const totalGifts = physicalGifts.length;
  const pendingShipments = physicalGifts.filter(
    (g) => g.status === "Placed" || g.status === "Packed",
  ).length;
  const totalTdsScoops =
    voucherRows.reduce((s, v) => s + v.tdsScoops, 0) +
    physicalGifts.reduce((s, g) => s + calculateTdsScoops(g.baseScoops, tdsPercent), 0);

  const openEditGift = (gift: PhysicalGiftRedemption) => {
    setEditingGift(gift);
    setDraftStatus(gift.status);
    setDraftTracking(gift.trackingNumber);
    setEditError(null);
  };

  const handleSaveGiftStatus = () => {
    if (!editingGift) return;
    const trimmedTracking = draftTracking.trim();
    if (draftStatus === "Shipped" && trimmedTracking.length < 3) {
      setEditError("A tracking number is required when moving a gift to Shipped.");
      return;
    }

    const prevStatus = editingGift.status;
    setPhysicalGifts((prev) =>
      prev.map((g) =>
        g.id === editingGift.id
          ? { ...g, status: draftStatus, trackingNumber: trimmedTracking }
          : g,
      ),
    );

    if (prevStatus !== draftStatus || trimmedTracking !== editingGift.trackingNumber) {
      setRedemptionAudit((prev) => [
        {
          id: `RAUD-${103 + prev.length}`,
          redemptionId: editingGift.id,
          giftName: editingGift.giftName,
          employeeName: editingGift.userName,
          previousStatus: prevStatus,
          newStatus: draftStatus,
          trackingNumber: trimmedTracking || "—",
          performedBy: settings.adminName,
          timestamp: nowStamp(),
        },
        ...prev,
      ]);
    }

    toast.success(`Updated ${editingGift.id} (${editingGift.giftName}) to ${draftStatus}.`);
    setEditingGift(null);
  };

  const voucherColumns: Column<VoucherRedemption>[] = [
    {
      key: "userName",
      header: "User Name",
      sortValue: (r) => r.userName,
      className: "font-semibold",
      cell: (r) => r.userName,
    },
    {
      key: "empCode",
      header: "Employee Code",
      sortValue: (r) => r.empCode,
      className: "font-mono text-xs",
      cell: (r) => r.empCode,
    },
    {
      key: "voucherName",
      header: "Voucher",
      sortValue: (r) => r.voucherName,
      cell: (r) => r.voucherName,
    },
    {
      key: "value",
      header: "Value (₹)",
      align: "right",
      sortValue: (r) => r.voucherValueInr,
      cell: (r) => `₹${formatNumber(r.voucherValueInr)}`,
    },
    {
      key: "base",
      header: "Base Scoops",
      align: "right",
      sortValue: (r) => r.baseScoops,
      cell: (r) => formatNumber(r.baseScoops),
    },
    {
      key: "tds",
      header: `TDS (${tdsPercent}%)`,
      align: "right",
      sortValue: (r) => r.tdsScoops,
      cell: (r) => formatNumber(r.tdsScoops),
    },
    {
      key: "total",
      header: "Total Deducted",
      align: "right",
      sortValue: (r) => r.totalScoopsDeducted,
      className: "font-bold",
      cell: (r) => formatNumber(r.totalScoopsDeducted),
    },
    {
      key: "code",
      header: "Voucher Code",
      sortValue: (r) => maskVoucherCode(r.voucherCode),
      exportValue: (r) => maskVoucherCode(r.voucherCode),
      className: "font-mono text-xs",
      cell: (r) => maskVoucherCode(r.voucherCode),
    },
    {
      key: "date",
      header: "Redemption Date",
      sortValue: (r) => r.redemptionDate,
      className: "whitespace-nowrap",
      cell: (r) => formatDisplayDate(r.redemptionDate),
    },
  ];

  const giftColumns: Column<PhysicalGiftRedemption>[] = [
    {
      key: "userName",
      header: "User Name",
      sortValue: (r) => r.userName,
      cell: (r) => (
        <div>
          <p className="font-semibold">{r.userName}</p>
          <p className="font-mono text-xs text-muted-foreground">{r.empCode}</p>
        </div>
      ),
    },
    { key: "giftName", header: "Gift", sortValue: (r) => r.giftName, cell: (r) => r.giftName },
    {
      key: "base",
      header: "Base Scoops",
      align: "right",
      sortValue: (r) => r.baseScoops,
      cell: (r) => formatNumber(r.baseScoops),
    },
    {
      key: "tds",
      header: `TDS (${tdsPercent}%)`,
      align: "right",
      sortValue: (r) => r.tdsScoops,
      cell: (r) => formatNumber(r.tdsScoops),
    },
    {
      key: "total",
      header: "Total Deducted",
      align: "right",
      sortValue: (r) => r.totalScoopsDeducted,
      className: "font-bold",
      cell: (r) => formatNumber(r.totalScoopsDeducted),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (r) => r.status,
      cell: (r) => <StatusBadge tone={giftStatusTone[r.status]}>{r.status}</StatusBadge>,
    },
    {
      key: "tracking",
      header: "Tracking Number",
      sortValue: (r) => r.trackingNumber,
      className: "font-mono text-xs",
      cell: (r) => r.trackingNumber || "—",
    },
    {
      key: "date",
      header: "Date",
      sortValue: (r) => r.redemptionDate,
      className: "whitespace-nowrap",
      cell: (r) => formatDisplayDate(r.redemptionDate),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      cell: (r) => (
        <div className="inline-flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={() => setDetailGift(r)}>
            <Eye aria-hidden="true" />
            Details
          </Button>
          <Button variant="ghost" size="sm" onClick={() => openEditGift(r)}>
            <Pencil aria-hidden="true" />
            Update
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title={title} description={description}>
        <StatusBadge tone="warning" dot={false} className="border border-dashed px-3 py-1.5">
          TDS Rate: {tdsPercent}% (Pending legal confirmation)
        </StatusBadge>
      </PageHeader>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Receipt}
          tone="info"
          label="Voucher Issues"
          value={formatNumber(totalVouchers)}
          hint="Issued with instant codes"
        />
        <KpiCard
          icon={Gift}
          tone="danger"
          label="Physical Gifts"
          value={formatNumber(totalGifts)}
          hint="Tracked fulfillment orders"
        />
        <KpiCard
          icon={Truck}
          tone="warning"
          label="Pending Dispatch"
          value={formatNumber(pendingShipments)}
          hint="Placed or Packed"
        />
        <KpiCard
          icon={PackageCheck}
          tone="neutral"
          label="Total TDS Scoops"
          value={formatNumber(totalTdsScoops)}
          hint={`Calculated at ${tdsPercent}%`}
        />
      </div>

      <Tabs defaultValue="vouchers" className="mt-4">
        <TabsList>
          <TabsTrigger value="vouchers">Vouchers</TabsTrigger>
          <TabsTrigger value="gifts">Physical Gifts</TabsTrigger>
          <TabsTrigger value="audit">Status Audit Log ({redemptionAudit.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="vouchers" className="mt-3">
          <SectionCard
            title="Voucher Redemption Issue Log"
            description="Digital vouchers with base Scoops, TDS deduction, and masked voucher codes."
          >
            <DataTable
              data={voucherRows}
              columns={voucherColumns}
              rowKey={(r) => r.id}
              searchText={(r) =>
                `${r.userName} ${r.empCode} ${r.voucherName} ${maskVoucherCode(r.voucherCode)}`
              }
              searchPlaceholder="Search user, code or voucher"
              exportName="voucher-redemptions"
              emptyMessage="No voucher redemptions recorded."
            />
          </SectionCard>
        </TabsContent>

        <TabsContent value="gifts" className="mt-3">
          <SectionCard
            title="Physical Gift Fulfillment"
            description="Update fulfillment status and tracking numbers. Moving to Shipped requires a tracking number."
          >
            <DataTable
              data={giftRows}
              columns={giftColumns}
              rowKey={(r) => r.id}
              searchText={(r) => `${r.userName} ${r.empCode} ${r.giftName} ${r.trackingNumber}`}
              searchPlaceholder="Search user, gift or tracking"
              exportName="physical-gift-redemptions"
              emptyMessage="No physical gift redemptions match your filter."
              toolbar={
                <FilterSelect
                  label="Status"
                  value={giftStatusFilter}
                  onChange={setGiftStatusFilter}
                  options={[
                    { value: "all", label: "All Statuses" },
                    ...GIFT_STATUSES.map((s) => ({ value: s, label: s })),
                  ]}
                  className="w-full sm:w-[155px]"
                />
              }
            />
          </SectionCard>
        </TabsContent>

        <TabsContent value="audit" className="mt-3">
          <SectionCard
            title="Physical Gift Status Audit Trail"
            description="Every status and tracking update is logged with previous and new status."
          >
            {redemptionAudit.length > 0 ? (
              <ul className="divide-y rounded-lg border">
                {redemptionAudit.map((entry) => (
                  <li
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold">
                        <span className="font-mono text-xs">{entry.redemptionId}</span> ·{" "}
                        {entry.giftName} ({entry.employeeName})
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Status: <strong>{entry.previousStatus}</strong> →{" "}
                        <strong>{entry.newStatus}</strong> · Tracking:{" "}
                        <span className="font-mono">{entry.trackingNumber}</span> · By{" "}
                        {entry.performedBy}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                      <History className="size-3.5" aria-hidden="true" />
                      {entry.timestamp}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-lg border p-6 text-center text-sm text-muted-foreground">
                No status updates recorded yet.
              </p>
            )}
          </SectionCard>
        </TabsContent>
      </Tabs>

      {/* Gift Details Modal */}
      <Dialog
        open={Boolean(detailGift)}
        onOpenChange={(open) => (open ? undefined : setDetailGift(null))}
      >
        <DialogContent className="sm:max-w-md">
          {detailGift ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle>{detailGift.giftName}</DialogTitle>
                  <StatusBadge tone={giftStatusTone[detailGift.status]}>
                    {detailGift.status}
                  </StatusBadge>
                </div>
                <DialogDescription>
                  {detailGift.id} · {detailGift.userName} ({detailGift.empCode})
                </DialogDescription>
              </DialogHeader>
              <dl className="space-y-2.5 rounded-lg border p-3.5 text-sm">
                <div>
                  <dt className="text-xs text-muted-foreground">Delivery Address</dt>
                  <dd className="mt-0.5 font-medium">{detailGift.deliveryAddress}</dd>
                </div>
                <div className="flex justify-between gap-2 border-t pt-2">
                  <dt className="text-muted-foreground">Tracking Number</dt>
                  <dd className="font-mono text-xs font-semibold">
                    {detailGift.trackingNumber || "Not assigned"}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">Base Scoops</dt>
                  <dd className="tabular-nums">{formatNumber(detailGift.baseScoops)}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-muted-foreground">TDS ({tdsPercent}%)</dt>
                  <dd className="tabular-nums">
                    {formatNumber(calculateTdsScoops(detailGift.baseScoops, tdsPercent))}
                  </dd>
                </div>
                <div className="flex justify-between gap-2 border-t pt-2 font-bold">
                  <dt>Total Deducted</dt>
                  <dd className="tabular-nums">
                    {formatNumber(
                      detailGift.baseScoops + calculateTdsScoops(detailGift.baseScoops, tdsPercent),
                    )}{" "}
                    Scoops
                  </dd>
                </div>
              </dl>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Update Status & Tracking Modal */}
      <Dialog
        open={Boolean(editingGift)}
        onOpenChange={(open) => (open ? undefined : setEditingGift(null))}
      >
        <DialogContent className="sm:max-w-md">
          {editingGift ? (
            <>
              <DialogHeader>
                <DialogTitle>Update Fulfillment · {editingGift.id}</DialogTitle>
                <DialogDescription>
                  {editingGift.giftName} for {editingGift.userName}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="gift-status">Fulfillment Status</Label>
                  <Select
                    value={draftStatus}
                    onValueChange={(v) => {
                      setDraftStatus(v as GiftStatus);
                      setEditError(null);
                    }}
                  >
                    <SelectTrigger id="gift-status">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {GIFT_STATUSES.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gift-tracking">
                    Tracking Number {draftStatus === "Shipped" ? "(Required)" : "(Optional)"}
                  </Label>
                  <Input
                    id="gift-tracking"
                    value={draftTracking}
                    onChange={(e) => {
                      setDraftTracking(e.target.value);
                      setEditError(null);
                    }}
                    placeholder="e.g. BD-774192830-IN"
                  />
                </div>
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
                <Button type="button" variant="outline" onClick={() => setEditingGift(null)}>
                  Cancel
                </Button>
                <Button type="button" onClick={handleSaveGiftStatus}>
                  Save Status
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
}
