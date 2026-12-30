import {
  ArrowDownLeft,
  ArrowUpRight,
  Banknote,
  Coins,
  Eye,
  MoreHorizontal,
  Scale,
  SlidersHorizontal,
  Wallet,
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  formatCompact,
  formatINR,
  formatNumber,
  formatScoopRate,
  percent,
  scoopsToRupees,
} from "@/lib/format";
import { computeUserScoopStats, sumStats } from "@/lib/metrics";
import {
  LEDGER_TYPES,
  ROLES,
  type LedgerEntry,
  type LedgerStatus,
  type LedgerType,
  type ScoopAuditEntry,
  type TeamUser,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const title = "Scoops Management";
const description =
  "Monitor Scoops issued, redeemed, adjusted, and outstanding across the Scoop Club programme.";

const statusTone: Record<LedgerStatus, Tone> = {
  Completed: "success",
  Pending: "warning",
  Reversed: "neutral",
};

const typeTone: Record<LedgerType, Tone> = {
  "Placement credit": "info",
  "Scoop Stone": "success",
  Game: "info",
  Redemption: "warning",
  TDS: "danger",
  "Manual adjustment": "neutral",
};

function formatDisplayDate(isoDate: string): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function formatNowAudit(): { isoDate: string; dateTime: string } {
  const now = new Date();
  const isoDate = now.toISOString().slice(0, 10);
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
  return { isoDate, dateTime: `${datePart}, ${timePart}` };
}

interface UserBalanceRow {
  user: TeamUser;
  totalEarned: number;
  totalRedeemed: number;
  currentBalance: number;
  rupeeValue: number;
}

export function ScoopsPage() {
  const {
    regions,
    setRegions,
    users,
    setUsers,
    ledger,
    setLedger,
    scoopAdjustments,
    setScoopAdjustments,
    settings,
  } = useStore();

  // Transaction History filters
  const [txRegion, setTxRegion] = useState("all");
  const [txRole, setTxRole] = useState("all");
  const [txType, setTxType] = useState("all");
  const [txStatus, setTxStatus] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // User Scoop Balances filters
  const [balRegion, setBalRegion] = useState("all");
  const [balRole, setBalRole] = useState("all");

  // Audit Trail filter
  const [auditDirection, setAuditDirection] = useState("all");

  // Detail Sheets
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<LedgerEntry | null>(null);

  // Adjust Scoops Dialog
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustStep, setAdjustStep] = useState<"form" | "confirm">("form");
  const [employeeQuery, setEmployeeQuery] = useState("");
  const [adjustUserId, setAdjustUserId] = useState<string>("");
  const [adjustDirection, setAdjustDirection] = useState<"Credit" | "Debit">("Credit");
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustReason, setAdjustReason] = useState("");
  const [adjustReference, setAdjustReference] = useState("");
  const [adjustError, setAdjustError] = useState<string | null>(null);

  // Programme KPIs
  const seasonStats = sumStats(regions, "season");
  const totalIssued = seasonStats.scoopsIssued;
  const totalRedeemed = seasonStats.scoopsRedeemed;
  const outstandingScoops = Math.max(0, totalIssued - totalRedeemed);
  const outstandingLiability = scoopsToRupees(outstandingScoops, settings.scoopsPerRupee);

  // Derived user balance rows directly from user.scoops and ledger entries
  const userBalances = useMemo<UserBalanceRow[]>(() => {
    const statsMap = computeUserScoopStats(ledger);
    return users.map((user) => {
      const stats = statsMap.get(user.id);
      const totalEarned = stats?.earned ?? 0;
      const totalRedeemed = stats?.redeemed ?? 0;
      const currentBalance = user.scoops;

      return {
        user,
        totalEarned,
        totalRedeemed,
        currentBalance,
        rupeeValue: scoopsToRupees(currentBalance, settings.scoopsPerRupee),
      };
    });
  }, [users, ledger, settings.scoopsPerRupee]);

  const filteredTransactions = useMemo(() => {
    return ledger.filter((tx) => {
      if (txRegion !== "all" && tx.region !== txRegion) return false;
      if (txRole !== "all" && tx.role !== txRole) return false;
      if (txType !== "all" && tx.type !== txType) return false;
      if (txStatus !== "all" && tx.status !== txStatus) return false;
      if (fromDate && tx.date < fromDate) return false;
      if (toDate && tx.date > toDate) return false;
      return true;
    });
  }, [ledger, txRegion, txRole, txType, txStatus, fromDate, toDate]);

  const filteredBalances = useMemo(() => {
    return userBalances.filter(
      (row) =>
        (balRegion === "all" || row.user.region === balRegion) &&
        (balRole === "all" || row.user.role === balRole),
    );
  }, [userBalances, balRegion, balRole]);

  const filteredAudit = useMemo(() => {
    return scoopAdjustments.filter(
      (entry) => auditDirection === "all" || entry.direction === auditDirection,
    );
  }, [scoopAdjustments, auditDirection]);

  const detailUserRow = userBalances.find((row) => row.user.id === selectedUserId) ?? null;
  const detailUserTransactions = useMemo(
    () => (selectedUserId ? ledger.filter((tx) => tx.userId === selectedUserId) : []),
    [ledger, selectedUserId],
  );

  // Adjust dialog helpers
  const matchingEmployees = useMemo(() => {
    const q = employeeQuery.trim().toLowerCase();
    const list = q
      ? users.filter(
          (u) =>
            u.name.toLowerCase().includes(q) ||
            u.empCode.toLowerCase().includes(q) ||
            u.region.toLowerCase().includes(q),
        )
      : users;
    return list.slice(0, 12);
  }, [users, employeeQuery]);

  const selectedAdjustUser = users.find((u) => u.id === adjustUserId) ?? null;
  const parsedAmount = Math.round(Number(adjustAmount));

  const openAdjustDialog = (preselectedUser?: TeamUser) => {
    setAdjustStep("form");
    setEmployeeQuery(preselectedUser ? `${preselectedUser.name} (${preselectedUser.empCode})` : "");
    setAdjustUserId(preselectedUser?.id ?? "");
    setAdjustDirection("Credit");
    setAdjustAmount("");
    setAdjustReason("");
    setAdjustReference("");
    setAdjustError(null);
    setAdjustOpen(true);
  };

  const handleReviewAdjustment = () => {
    if (!selectedAdjustUser) {
      setAdjustError("Please select an employee.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setAdjustError("Enter a positive number of Scoops.");
      return;
    }
    if (adjustDirection === "Debit" && parsedAmount > selectedAdjustUser.scoops) {
      setAdjustError(
        `Insufficient balance. ${selectedAdjustUser.name} currently has ${formatNumber(selectedAdjustUser.scoops)} Scoops.`,
      );
      return;
    }
    if (adjustReason.trim().length < 3) {
      setAdjustError("Please enter a reason for this adjustment.");
      return;
    }
    setAdjustError(null);
    setAdjustStep("confirm");
  };

  const handleConfirmAdjustment = () => {
    if (!selectedAdjustUser || !Number.isFinite(parsedAmount) || parsedAmount <= 0) return;

    const delta = adjustDirection === "Credit" ? parsedAmount : -parsedAmount;
    const { isoDate, dateTime } = formatNowAudit();
    const nextNum = 205 + scoopAdjustments.length;
    const adjId = `ADJ-${nextNum}`;
    const refText = adjustReference.trim() || adjId;
    const reasonText = adjustReason.trim();

    // 1. Update employee's mock balance
    setUsers((prev) =>
      prev.map((u) =>
        u.id === selectedAdjustUser.id ? { ...u, scoops: Math.max(0, u.scoops + delta) } : u,
      ),
    );

    // 2. Keep regional programme issued Scoops consistent with manual adjustments
    setRegions((prev) =>
      prev.map((r) =>
        r.name === selectedAdjustUser.region
          ? {
              ...r,
              season: {
                ...r.season,
                scoopsIssued: Math.max(0, r.season.scoopsIssued + delta),
              },
            }
          : r,
      ),
    );

    // 3. Add transaction to ledger
    const newTx: LedgerEntry = {
      id: `TXN-${9019 + ledger.length}`,
      date: isoDate,
      userId: selectedAdjustUser.id,
      user: selectedAdjustUser.name,
      empCode: selectedAdjustUser.empCode,
      role: selectedAdjustUser.role,
      region: selectedAdjustUser.region,
      type: "Manual adjustment",
      description: reasonText,
      reference: refText,
      scoops: delta,
      status: "Completed",
    };
    setLedger((prev) => [newTx, ...prev]);

    // 4. Add immutable audit entry
    const newAudit: ScoopAuditEntry = {
      id: adjId,
      userId: selectedAdjustUser.id,
      employeeName: selectedAdjustUser.name,
      empCode: selectedAdjustUser.empCode,
      direction: adjustDirection,
      scoops: parsedAmount,
      reason: reasonText,
      reference: refText,
      performedBy: settings.adminName,
      dateTime,
    };
    setScoopAdjustments((prev) => [newAudit, ...prev]);

    setAdjustOpen(false);
    toast.success(
      `${adjustDirection === "Credit" ? "Credited" : "Debited"} ${formatNumber(parsedAmount)} Scoops ${
        adjustDirection === "Credit" ? "to" : "from"
      } ${selectedAdjustUser.name}`,
    );
  };

  // Columns: Transaction History
  const transactionColumns: Column<LedgerEntry>[] = [
    {
      key: "id",
      header: "Transaction ID",
      sortValue: (tx) => tx.id,
      className: "whitespace-nowrap font-mono text-xs font-semibold",
      cell: (tx) => tx.id,
    },
    {
      key: "user",
      header: "Employee Name",
      sortValue: (tx) => tx.user,
      className: "whitespace-nowrap font-semibold",
      cell: (tx) => tx.user,
    },
    {
      key: "empCode",
      header: "Employee Code",
      sortValue: (tx) => tx.empCode,
      className: "whitespace-nowrap text-muted-foreground",
      cell: (tx) => tx.empCode,
    },
    {
      key: "role",
      header: "Role",
      sortValue: (tx) => tx.role,
      className: "whitespace-nowrap",
      cell: (tx) => (
        <StatusBadge tone={tx.role === "ASM" || tx.role === "RSM" ? "info" : "neutral"} dot={false}>
          {tx.role}
        </StatusBadge>
      ),
    },
    {
      key: "region",
      header: "Region",
      sortValue: (tx) => tx.region,
      className: "whitespace-nowrap",
      cell: (tx) => tx.region,
    },
    {
      key: "type",
      header: "Transaction Type",
      sortValue: (tx) => tx.type,
      className: "whitespace-nowrap",
      cell: (tx) => <StatusBadge tone={typeTone[tx.type]}>{tx.type}</StatusBadge>,
    },
    {
      key: "scoops",
      header: "Scoops",
      align: "right",
      sortValue: (tx) => tx.scoops,
      className: "whitespace-nowrap",
      cell: (tx) => (
        <span className={cn("font-semibold", tx.scoops >= 0 ? "text-success" : "text-primary")}>
          {tx.scoops >= 0 ? `+${formatNumber(tx.scoops)}` : formatNumber(tx.scoops)}
        </span>
      ),
    },
    {
      key: "reference",
      header: "Reference",
      sortValue: (tx) => tx.reference,
      className: "whitespace-nowrap font-mono text-xs text-muted-foreground",
      cell: (tx) => tx.reference,
    },
    {
      key: "date",
      header: "Date",
      sortValue: (tx) => tx.date,
      className: "whitespace-nowrap text-muted-foreground",
      cell: (tx) => formatDisplayDate(tx.date),
    },
    {
      key: "status",
      header: "Status",
      sortValue: (tx) => tx.status,
      className: "whitespace-nowrap",
      cell: (tx) => <StatusBadge tone={statusTone[tx.status]}>{tx.status}</StatusBadge>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      className: "whitespace-nowrap",
      cell: (tx) => (
        <div onClick={(event) => event.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                aria-label={`Actions for ${tx.id}`}
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={() => setSelectedTx(tx)}>
                <Eye aria-hidden="true" />
                View Transaction
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setSelectedUserId(tx.userId)}>
                <Wallet aria-hidden="true" />
                View Employee Balance
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  const targetUser = users.find((u) => u.id === tx.userId);
                  openAdjustDialog(targetUser);
                }}
              >
                <SlidersHorizontal aria-hidden="true" />
                Adjust Scoops
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  // Columns: User Scoop Balances
  const balanceColumns: Column<UserBalanceRow>[] = [
    {
      key: "name",
      header: "Employee Name",
      sortValue: (r) => r.user.name,
      className: "whitespace-nowrap font-semibold",
      cell: (r) => r.user.name,
    },
    {
      key: "empCode",
      header: "Employee Code",
      sortValue: (r) => r.user.empCode,
      className: "whitespace-nowrap text-muted-foreground",
      cell: (r) => r.user.empCode,
    },
    {
      key: "role",
      header: "Role",
      sortValue: (r) => r.user.role,
      className: "whitespace-nowrap",
      cell: (r) => (
        <StatusBadge
          tone={r.user.role === "ASM" || r.user.role === "RSM" ? "info" : "neutral"}
          dot={false}
        >
          {r.user.role}
        </StatusBadge>
      ),
    },
    {
      key: "region",
      header: "Region",
      sortValue: (r) => r.user.region,
      className: "whitespace-nowrap",
      cell: (r) => r.user.region,
    },
    {
      key: "earned",
      header: "Total Scoops Earned",
      align: "right",
      sortValue: (r) => r.totalEarned,
      className: "whitespace-nowrap",
      cell: (r) => formatNumber(r.totalEarned),
    },
    {
      key: "redeemed",
      header: "Total Scoops Redeemed",
      align: "right",
      sortValue: (r) => r.totalRedeemed,
      className: "whitespace-nowrap text-muted-foreground",
      cell: (r) => formatNumber(r.totalRedeemed),
    },
    {
      key: "balance",
      header: "Current Balance",
      align: "right",
      sortValue: (r) => r.currentBalance,
      className: "whitespace-nowrap font-semibold",
      cell: (r) => formatNumber(r.currentBalance),
    },
    {
      key: "rupeeValue",
      header: "Equivalent Rupee Value",
      align: "right",
      sortValue: (r) => r.rupeeValue,
      className: "whitespace-nowrap font-semibold text-success",
      cell: (r) => `₹${formatNumber(r.rupeeValue)}`,
    },
  ];

  // Columns: Audit Trail (immutable — no edit/delete actions)
  const auditColumns: Column<ScoopAuditEntry>[] = [
    {
      key: "id",
      header: "Adjustment ID",
      sortValue: (a) => a.id,
      className: "whitespace-nowrap font-mono text-xs font-semibold",
      cell: (a) => a.id,
    },
    {
      key: "employee",
      header: "Employee",
      sortValue: (a) => a.employeeName,
      className: "whitespace-nowrap",
      cell: (a) => (
        <div>
          <p className="font-semibold">{a.employeeName}</p>
          <p className="text-xs text-muted-foreground">{a.empCode}</p>
        </div>
      ),
    },
    {
      key: "direction",
      header: "Credit / Debit",
      sortValue: (a) => a.direction,
      className: "whitespace-nowrap",
      cell: (a) => (
        <StatusBadge tone={a.direction === "Credit" ? "success" : "danger"}>
          {a.direction}
        </StatusBadge>
      ),
    },
    {
      key: "scoops",
      header: "Scoop Amount",
      align: "right",
      sortValue: (a) => a.scoops,
      className: "whitespace-nowrap",
      cell: (a) => (
        <div>
          <p
            className={cn(
              "font-semibold",
              a.direction === "Credit" ? "text-success" : "text-primary",
            )}
          >
            {a.direction === "Credit" ? "+" : "−"}
            {formatNumber(a.scoops)}
          </p>
          <p className="text-xs text-muted-foreground">
            ₹{formatNumber(scoopsToRupees(a.scoops, settings.scoopsPerRupee))}
          </p>
        </div>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      sortValue: (a) => a.reason,
      className: "min-w-[220px]",
      cell: (a) => a.reason,
    },
    {
      key: "reference",
      header: "Reference",
      sortValue: (a) => a.reference,
      className: "whitespace-nowrap font-mono text-xs text-muted-foreground",
      cell: (a) => a.reference,
    },
    {
      key: "performedBy",
      header: "Performed By",
      sortValue: (a) => a.performedBy,
      className: "whitespace-nowrap",
      cell: (a) => a.performedBy,
    },
    {
      key: "dateTime",
      header: "Date & Time",
      sortValue: (a) => a.dateTime,
      className: "whitespace-nowrap text-muted-foreground",
      cell: (a) => a.dateTime,
    },
  ];

  return (
    <>
      <PageHeader title={title} description={description}>
        <Button onClick={() => openAdjustDialog()} className="w-full sm:w-auto">
          <SlidersHorizontal aria-hidden="true" />
          Adjust Scoops
        </Button>
      </PageHeader>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={Coins}
          tone="info"
          label="Total Scoops Issued"
          value={formatCompact(totalIssued)}
          hint={`${formatNumber(totalIssued)} Scoops · Worth ${formatINR(scoopsToRupees(totalIssued, settings.scoopsPerRupee))}`}
        />
        <KpiCard
          icon={ArrowUpRight}
          tone="success"
          label="Total Scoops Redeemed"
          value={formatCompact(totalRedeemed)}
          hint={`${formatNumber(totalRedeemed)} Scoops · ${percent(totalRedeemed, totalIssued)}% of issued`}
        />
        <KpiCard
          icon={Scale}
          tone="warning"
          label="Outstanding Scoops"
          value={formatCompact(outstandingScoops)}
          hint={`${formatNumber(outstandingScoops)} Scoops (Issued − Redeemed)`}
        />
        <KpiCard
          icon={Banknote}
          tone="danger"
          label="Outstanding Liability (₹)"
          value={formatINR(outstandingLiability)}
          hint={`₹${formatNumber(outstandingLiability)} · Conversion: ${formatScoopRate(settings.scoopsPerRupee)}`}
        />
      </div>

      <Tabs defaultValue="transactions" className="mt-6">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="transactions">Transaction History</TabsTrigger>
          <TabsTrigger value="balances">User Scoop Balances</TabsTrigger>
          <TabsTrigger value="audit">Audit Trail</TabsTrigger>
        </TabsList>

        <TabsContent value="transactions">
          <SectionCard
            className="[&_.overflow-x-auto]:pb-1 [&_.overflow-x-auto]:[scrollbar-width:thin]"
            title="Scoop transaction history"
            description="Programme credits, redemptions, and manual adjustments. Click a row to inspect details."
          >
            <DataTable
              data={filteredTransactions}
              columns={transactionColumns}
              rowKey={(tx) => tx.id}
              searchText={(tx) =>
                `${tx.id} ${tx.user} ${tx.empCode} ${tx.reference} ${tx.description}`
              }
              searchPlaceholder="Search ID, employee or reference"
              onRowClick={(tx) => setSelectedTx(tx)}
              initialSort={{ key: "date", dir: "desc" }}
              exportName="scoop-transactions"
              toolbar={
                <>
                  <FilterSelect
                    label="Region"
                    value={txRegion}
                    onChange={setTxRegion}
                    options={[
                      { value: "all", label: "All regions" },
                      ...regions.map((r) => ({ value: r.name, label: r.name })),
                    ]}
                    className="w-full sm:w-[140px]"
                  />
                  <FilterSelect
                    label="Role"
                    value={txRole}
                    onChange={setTxRole}
                    options={[
                      { value: "all", label: "All roles" },
                      ...ROLES.map((r) => ({ value: r, label: r })),
                    ]}
                    className="w-full sm:w-[125px]"
                  />
                  <FilterSelect
                    label="Transaction Type"
                    value={txType}
                    onChange={setTxType}
                    options={[
                      { value: "all", label: "All types" },
                      ...LEDGER_TYPES.map((t) => ({ value: t, label: t })),
                    ]}
                    className="w-full sm:w-[175px]"
                  />
                  <FilterSelect
                    label="Status"
                    value={txStatus}
                    onChange={setTxStatus}
                    options={[
                      { value: "all", label: "All statuses" },
                      { value: "Completed", label: "Completed" },
                      { value: "Pending", label: "Pending" },
                      { value: "Reversed", label: "Reversed" },
                    ]}
                    className="w-full sm:w-[140px]"
                  />
                  <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                    <Input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      aria-label="From date"
                      className="h-9 w-full bg-card sm:w-[140px]"
                    />
                    <Input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      aria-label="To date"
                      className="h-9 w-full bg-card sm:w-[140px]"
                    />
                    {fromDate || toDate ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setFromDate("");
                          setToDate("");
                        }}
                      >
                        Clear dates
                      </Button>
                    ) : null}
                  </div>
                </>
              }
            />
          </SectionCard>
        </TabsContent>

        <TabsContent value="balances">
          <SectionCard
            className="[&_.overflow-x-auto]:pb-1 [&_.overflow-x-auto]:[scrollbar-width:thin]"
            title="User Scoop balances"
            description={`Click any employee to view their full Scoop balance breakdown and transaction history. Rate: ${formatScoopRate(settings.scoopsPerRupee)}.`}
          >
            <DataTable
              data={filteredBalances}
              columns={balanceColumns}
              rowKey={(r) => r.user.id}
              searchText={(r) =>
                `${r.user.name} ${r.user.empCode} ${r.user.region} ${r.user.territory}`
              }
              searchPlaceholder="Search employee or code"
              onRowClick={(r) => setSelectedUserId(r.user.id)}
              initialSort={{ key: "balance", dir: "desc" }}
              exportName="user-scoop-balances"
              toolbar={
                <>
                  <FilterSelect
                    label="Region"
                    value={balRegion}
                    onChange={setBalRegion}
                    options={[
                      { value: "all", label: "All regions" },
                      ...regions.map((r) => ({ value: r.name, label: r.name })),
                    ]}
                    className="w-full sm:w-[150px]"
                  />
                  <FilterSelect
                    label="Role"
                    value={balRole}
                    onChange={setBalRole}
                    options={[
                      { value: "all", label: "All roles" },
                      ...ROLES.map((r) => ({ value: r, label: r })),
                    ]}
                    className="w-full sm:w-[130px]"
                  />
                </>
              }
            />
          </SectionCard>
        </TabsContent>

        <TabsContent value="audit">
          <SectionCard
            className="[&_.overflow-x-auto]:pb-1 [&_.overflow-x-auto]:[scrollbar-width:thin]"
            title="Adjustment audit trail"
            description="Immutable log of all manual Scoop credits and debits performed by HO administrators."
          >
            <DataTable
              data={filteredAudit}
              columns={auditColumns}
              rowKey={(a) => a.id}
              searchText={(a) =>
                `${a.id} ${a.employeeName} ${a.empCode} ${a.reason} ${a.reference} ${a.performedBy}`
              }
              searchPlaceholder="Search adjustment ID, employee or reason"
              exportName="scoop-adjustment-audit"
              toolbar={
                <FilterSelect
                  label="Direction"
                  value={auditDirection}
                  onChange={setAuditDirection}
                  options={[
                    { value: "all", label: "All adjustments" },
                    { value: "Credit", label: "Credit only" },
                    { value: "Debit", label: "Debit only" },
                  ]}
                  className="w-full sm:w-[160px]"
                />
              }
            />
          </SectionCard>
        </TabsContent>
      </Tabs>

      {/* User Balance & History Detail Dialog */}
      <Dialog
        open={Boolean(detailUserRow)}
        onOpenChange={(open) => (open ? undefined : setSelectedUserId(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          {detailUserRow ? (
            <>
              <DialogHeader>
                <DialogTitle>{detailUserRow.user.name}</DialogTitle>
                <DialogDescription>
                  {detailUserRow.user.empCode} · {detailUserRow.user.role} ·{" "}
                  {detailUserRow.user.region} ({detailUserRow.user.territory})
                </DialogDescription>
              </DialogHeader>

              <dl className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Current Balance</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">
                    {formatNumber(detailUserRow.currentBalance)} Scoops
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Equivalent Rupee Value</dt>
                  <dd className="mt-1 text-lg font-bold text-success tabular-nums">
                    ₹{formatNumber(detailUserRow.rupeeValue)}
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Total Scoops Earned</dt>
                  <dd className="mt-1 text-base font-semibold tabular-nums">
                    {formatNumber(detailUserRow.totalEarned)}
                  </dd>
                </div>
                <div className="rounded-lg border p-3">
                  <dt className="text-xs text-muted-foreground">Total Scoops Redeemed</dt>
                  <dd className="mt-1 text-base font-semibold tabular-nums">
                    {formatNumber(detailUserRow.totalRedeemed)}
                  </dd>
                </div>
              </dl>

              <Button
                className="mt-4 w-full"
                variant="outline"
                onClick={() => {
                  const target = detailUserRow.user;
                  setSelectedUserId(null);
                  openAdjustDialog(target);
                }}
              >
                <SlidersHorizontal aria-hidden="true" />
                Adjust {detailUserRow.user.name}'s Scoops
              </Button>

              <div className="mt-4">
                <h3 className="text-sm font-semibold">Transaction history</h3>
                {detailUserTransactions.length > 0 ? (
                  <ul className="mt-2 divide-y rounded-lg border">
                    {detailUserTransactions.map((tx) => (
                      <li
                        key={tx.id}
                        className="flex items-start justify-between gap-3 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-xs font-semibold">{tx.id}</span>
                            <StatusBadge tone={typeTone[tx.type]} dot={false}>
                              {tx.type}
                            </StatusBadge>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">{tx.description}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {formatDisplayDate(tx.date)} · Ref: {tx.reference}
                          </p>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 text-sm font-bold tabular-nums",
                            tx.scoops >= 0 ? "text-success" : "text-primary",
                          )}
                        >
                          {tx.scoops >= 0 ? `+${formatNumber(tx.scoops)}` : formatNumber(tx.scoops)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 rounded-lg border p-4 text-center text-xs text-muted-foreground">
                    No recent transactions recorded in the current ledger for this employee.
                  </p>
                )}
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Single Transaction Detail Dialog */}
      <Dialog
        open={Boolean(selectedTx)}
        onOpenChange={(open) => (open ? undefined : setSelectedTx(null))}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
          {selectedTx ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <DialogTitle className="font-mono">{selectedTx.id}</DialogTitle>
                  <StatusBadge tone={statusTone[selectedTx.status]}>
                    {selectedTx.status}
                  </StatusBadge>
                </div>
                <DialogDescription>
                  {selectedTx.type} · {formatDisplayDate(selectedTx.date)}
                </DialogDescription>
              </DialogHeader>

              <dl className="mt-4 space-y-3 rounded-lg border p-4 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Employee</dt>
                  <dd className="font-semibold text-right">
                    {selectedTx.user} ({selectedTx.empCode})
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Role & Region</dt>
                  <dd className="text-right">
                    {selectedTx.role} · {selectedTx.region}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Scoops</dt>
                  <dd
                    className={cn(
                      "font-bold tabular-nums",
                      selectedTx.scoops >= 0 ? "text-success" : "text-primary",
                    )}
                  >
                    {selectedTx.scoops >= 0
                      ? `+${formatNumber(selectedTx.scoops)}`
                      : formatNumber(selectedTx.scoops)}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Rupee Equivalent</dt>
                  <dd className="font-semibold tabular-nums">
                    ₹
                    {formatNumber(
                      Math.abs(scoopsToRupees(selectedTx.scoops, settings.scoopsPerRupee)),
                    )}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Reference</dt>
                  <dd className="font-mono text-xs">{selectedTx.reference}</dd>
                </div>
                <div className="border-t pt-3">
                  <dt className="text-xs text-muted-foreground">Description</dt>
                  <dd className="mt-1 text-sm">{selectedTx.description}</dd>
                </div>
              </dl>

              <Button
                className="mt-4 w-full"
                variant="outline"
                onClick={() => {
                  const uid = selectedTx.userId;
                  setSelectedTx(null);
                  setSelectedUserId(uid);
                }}
              >
                <Wallet aria-hidden="true" />
                View {selectedTx.user}'s Balance
              </Button>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Manual Scoop Adjustment Dialog */}
      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {adjustStep === "form" ? "Adjust Scoops" : "Confirm Scoop Adjustment"}
            </DialogTitle>
            <DialogDescription>
              {adjustStep === "form"
                ? "Demo mode: manual credits and debits update mock balances and create an immutable audit entry."
                : "Review the adjustment details below before applying."}
            </DialogDescription>
          </DialogHeader>

          {adjustStep === "form" ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="adjust-employee-search">Employee</Label>
                <Input
                  id="adjust-employee-search"
                  value={employeeQuery}
                  onChange={(e) => {
                    setEmployeeQuery(e.target.value);
                    if (adjustUserId) setAdjustUserId("");
                  }}
                  placeholder="Search by name, employee code, or region"
                />
                {!selectedAdjustUser ? (
                  <div className="max-h-40 overflow-y-auto rounded-lg border divide-y">
                    {matchingEmployees.length > 0 ? (
                      matchingEmployees.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setAdjustUserId(u.id);
                            setEmployeeQuery(`${u.name} (${u.empCode})`);
                            setAdjustError(null);
                          }}
                          className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-muted/50"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium">{u.name}</p>
                            <p className="truncate text-xs text-muted-foreground">
                              {u.empCode} · {u.role} · {u.region}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-semibold tabular-nums">
                            {formatNumber(u.scoops)} Scoops
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="px-3 py-4 text-center text-xs text-muted-foreground">
                        No matching employees found.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 p-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold">{selectedAdjustUser.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {selectedAdjustUser.empCode} · {selectedAdjustUser.role} ·{" "}
                        {selectedAdjustUser.region}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold tabular-nums">
                        {formatNumber(selectedAdjustUser.scoops)} Scoops
                      </p>
                      <p className="text-xs text-muted-foreground">
                        ₹
                        {formatNumber(
                          scoopsToRupees(selectedAdjustUser.scoops, settings.scoopsPerRupee),
                        )}
                      </p>
                    </div>
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label>Adjustment Type</Label>
                  <div>
                    <Segmented
                      label="Adjustment type"
                      value={adjustDirection}
                      onChange={(value) => {
                        setAdjustDirection(value);
                        setAdjustError(null);
                      }}
                      options={[
                        { value: "Credit", label: "Credit (+)" },
                        { value: "Debit", label: "Debit (−)" },
                      ]}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="adjust-amount">Number of Scoops</Label>
                  <Input
                    id="adjust-amount"
                    type="number"
                    min={1}
                    step={1}
                    value={adjustAmount}
                    onChange={(e) => {
                      setAdjustAmount(e.target.value);
                      setAdjustError(null);
                    }}
                    placeholder="e.g. 500"
                  />
                  {Number.isFinite(parsedAmount) && parsedAmount > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Equivalent value: ₹
                      {formatNumber(scoopsToRupees(parsedAmount, settings.scoopsPerRupee))}
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="adjust-reason">Reason for adjustment</Label>
                <Textarea
                  id="adjust-reason"
                  rows={2}
                  maxLength={200}
                  value={adjustReason}
                  onChange={(e) => {
                    setAdjustReason(e.target.value);
                    setAdjustError(null);
                  }}
                  placeholder="Explain why Scoops are being credited or debited"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="adjust-ref">Reference / remarks (optional)</Label>
                <Input
                  id="adjust-ref"
                  maxLength={40}
                  value={adjustReference}
                  onChange={(e) => setAdjustReference(e.target.value)}
                  placeholder="e.g. TKT-9102 or HO-MEMO-15"
                />
              </div>

              {adjustError ? (
                <p
                  className="rounded-lg bg-primary-soft p-3 text-xs font-medium text-primary"
                  role="alert"
                >
                  {adjustError}
                </p>
              ) : null}
            </div>
          ) : selectedAdjustUser ? (
            <div className="space-y-4">
              <div className="rounded-lg border p-4 space-y-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Employee</span>
                  <span className="font-semibold">
                    {selectedAdjustUser.name} ({selectedAdjustUser.empCode})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Adjustment</span>
                  <StatusBadge tone={adjustDirection === "Credit" ? "success" : "danger"}>
                    {adjustDirection === "Credit" ? (
                      <ArrowDownLeft className="size-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="size-3.5" aria-hidden="true" />
                    )}
                    {adjustDirection} {formatNumber(parsedAmount)} Scoops (₹
                    {formatNumber(scoopsToRupees(parsedAmount, settings.scoopsPerRupee))})
                  </StatusBadge>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-muted-foreground">Current Balance</span>
                  <span className="tabular-nums">
                    {formatNumber(selectedAdjustUser.scoops)} Scoops
                  </span>
                </div>
                <div className="flex justify-between gap-2 border-t pt-2">
                  <span className="font-semibold">New Balance</span>
                  <span className="font-bold tabular-nums">
                    {formatNumber(
                      selectedAdjustUser.scoops +
                        (adjustDirection === "Credit" ? parsedAmount : -parsedAmount),
                    )}{" "}
                    Scoops
                  </span>
                </div>
                <div className="border-t pt-2">
                  <span className="text-xs text-muted-foreground">Reason</span>
                  <p className="mt-0.5">{adjustReason.trim()}</p>
                </div>
                {adjustReference.trim() ? (
                  <div>
                    <span className="text-xs text-muted-foreground">Reference</span>
                    <p className="mt-0.5 font-mono text-xs">{adjustReference.trim()}</p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          <DialogFooter>
            {adjustStep === "form" ? (
              <>
                <Button type="button" variant="outline" onClick={() => setAdjustOpen(false)}>
                  Cancel
                </Button>
                <Button type="button" onClick={handleReviewAdjustment}>
                  Confirm Adjustment
                </Button>
              </>
            ) : (
              <>
                <Button type="button" variant="outline" onClick={() => setAdjustStep("form")}>
                  Back
                </Button>
                <Button type="button" onClick={handleConfirmAdjustment}>
                  Apply Adjustment
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
