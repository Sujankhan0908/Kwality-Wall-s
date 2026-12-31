// Parked: not in scope, kept for possible client request.
import {
  ArrowUpRight,
  Calendar,
  Coins,
  Eye,
  MoreHorizontal,
  Scale,
  SlidersHorizontal,
  Wallet,
} from "lucide-react";
import { useMemo, useState } from "react";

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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  formatCompact,
  formatDateRange,
  formatDisplayDate,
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
  type LedgerType,
  type TeamUser,
} from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const title = "Scoops Management";
const description =
  "Monitor Scoops issued, redeemed, adjusted, and outstanding across the Scoop Club programme.";

const typeTone: Record<LedgerType, Tone> = {
  "Placement credit": "info",
  "Scoop Stone": "success",
  Game: "info",
  Redemption: "warning",
  TDS: "danger",
  "Manual adjustment": "neutral",
};

const MONTH_INDEX_BY_SHORT: Record<string, string> = {
  jan: "01",
  feb: "02",
  mar: "03",
  apr: "04",
  may: "05",
  jun: "06",
  jul: "07",
  aug: "08",
  sep: "09",
  oct: "10",
  nov: "11",
  dec: "12",
};

function adjustmentIsoDate(dateTime: string): string | null {
  const match = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/.exec(dateTime.trim());
  if (!match) return null;
  const month = MONTH_INDEX_BY_SHORT[match[2]!.toLowerCase()];
  if (!month) return null;
  return `${match[3]}-${month}-${match[1]!.padStart(2, "0")}`;
}

interface UserBalanceRow {
  user: TeamUser;
  totalEarned: number;
  totalRedeemed: number;
  currentBalance: number;
  rupeeValue: number;
}

export function ScoopsPage() {
  const { regions, users, ledger, scoopAdjustments, settings } = useStore();

  // Transaction History filters
  const [txRegion, setTxRegion] = useState("all");
  const [txRole, setTxRole] = useState("all");
  const [txType, setTxType] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  // User Scoop Balances filters
  const [balRegion, setBalRegion] = useState("all");
  const [balRole, setBalRole] = useState("all");

  // Detail Sheets
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<LedgerEntry | null>(null);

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

  const filteredRangeAdjustments = useMemo(() => {
    return scoopAdjustments.filter((entry) => {
      if (!fromDate && !toDate) return true;
      const iso = adjustmentIsoDate(entry.dateTime);
      if (!iso) return false;
      if (fromDate && iso < fromDate) return false;
      if (toDate && iso > toDate) return false;
      return true;
    });
  }, [scoopAdjustments, fromDate, toDate]);

  const manualAdjustmentCount = filteredRangeAdjustments.length;
  const manualAdjustmentNet = filteredRangeAdjustments.reduce(
    (sum, entry) => sum + (entry.direction === "Credit" ? entry.scoops : -entry.scoops),
    0,
  );

  const dateRangeLabel =
    fromDate && toDate
      ? formatDateRange(fromDate, toDate)
      : fromDate
        ? `From ${formatDisplayDate(fromDate)}`
        : toDate
          ? `To ${formatDisplayDate(toDate)}`
          : "Date range";

  const filteredTransactions = useMemo(() => {
    return ledger.filter((tx) => {
      if (txRegion !== "all" && tx.region !== txRegion) return false;
      if (txRole !== "all" && tx.role !== txRole) return false;
      if (txType !== "all" && tx.type !== txType) return false;
      if (fromDate && tx.date < fromDate) return false;
      if (toDate && tx.date > toDate) return false;
      return true;
    });
  }, [ledger, txRegion, txRole, txType, fromDate, toDate]);

  const filteredBalances = useMemo(() => {
    return userBalances.filter(
      (row) =>
        (balRegion === "all" || row.user.region === balRegion) &&
        (balRole === "all" || row.user.role === balRole),
    );
  }, [userBalances, balRegion, balRole]);

  const detailUserRow = userBalances.find((row) => row.user.id === selectedUserId) ?? null;
  const detailUserTransactions = useMemo(
    () => (selectedUserId ? ledger.filter((tx) => tx.userId === selectedUserId) : []),
    [ledger, selectedUserId],
  );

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

  return (
    <>
      <PageHeader title={title} description={description} />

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
          hint={`Worth ₹${formatNumber(outstandingLiability)} at ${formatScoopRate(settings.scoopsPerRupee)}`}
        />
        <KpiCard
          icon={SlidersHorizontal}
          tone="danger"
          label="Manual adjustments"
          value={formatNumber(manualAdjustmentCount)}
          hint={`Net ${manualAdjustmentNet >= 0 ? `+${formatNumber(manualAdjustmentNet)}` : formatNumber(manualAdjustmentNet)} Scoops`}
        />
      </div>

      <Tabs defaultValue="transactions" className="mt-6">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="transactions">Transaction History</TabsTrigger>
          <TabsTrigger value="balances">User Scoop Balances</TabsTrigger>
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
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-9 w-full justify-start gap-2 bg-card font-normal sm:w-auto"
                      >
                        <Calendar className="size-4 text-muted-foreground" aria-hidden="true" />
                        <span>{dateRangeLabel}</span>
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent align="start" className="w-72 space-y-3 p-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="tx-from-date" className="text-xs">
                          From
                        </Label>
                        <Input
                          id="tx-from-date"
                          type="date"
                          value={fromDate}
                          onChange={(e) => setFromDate(e.target.value)}
                          className="h-9"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor="tx-to-date" className="text-xs">
                          To
                        </Label>
                        <Input
                          id="tx-to-date"
                          type="date"
                          value={toDate}
                          onChange={(e) => setToDate(e.target.value)}
                          className="h-9"
                        />
                      </div>
                      {fromDate || toDate ? (
                        <div className="flex justify-end">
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
                        </div>
                      ) : null}
                    </PopoverContent>
                  </Popover>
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
    </>
  );
}
