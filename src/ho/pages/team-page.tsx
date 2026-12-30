import { MoreHorizontal, UserCheck, UserPlus, UserX, Users } from "lucide-react";
import { useState } from "react";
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
import { formatNumber, percent } from "@/lib/format";
import { ROLES, type Role, type TeamUser, type UserStatus } from "@/lib/mock-data";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const statusTone: Record<UserStatus, Tone> = {
  Active: "success",
  Pending: "warning",
  Inactive: "neutral",
};

interface Draft {
  id: string | null;
  name: string;
  empCode: string;
  role: Role;
  region: string;
  asm: string;
  mobile: string;
}

const emptyDraft: Draft = {
  id: null,
  name: "",
  empCode: "",
  role: "CSO / SE / CSE",
  region: "West",
  asm: "Rohan Mehta",
  mobile: "",
};

export interface TeamSearch {
  q?: string | undefined;
  role?: string | undefined;
  region?: string | undefined;
  status?: string | undefined;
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
  const { users, setUsers, regions } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);

  const role = search.role ?? "all";
  const region = search.region ?? "all";
  const status = search.status ?? "all";

  const filtered = users.filter(
    (user) =>
      (role === "all" || user.role === role) &&
      (region === "all" || user.region === region) &&
      (status === "all" || user.status === status),
  );

  const setFilter = (key: "q" | "role" | "region" | "status", value: string) =>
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
    const needsAsm = draft.role !== "ASM" && draft.role !== "RSM";
    if (draft.id) {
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
    } else {
      const defaultTarget = draft.role === "RSSM" ? 25 : draft.role === "BDA" ? 125 : 150;
      const created: TeamUser = {
        id: `u-new-${Date.now()}`,
        name,
        empCode,
        role: draft.role,
        region: draft.region,
        territory: manager?.territory ?? "Unassigned",
        asm: needsAsm ? draft.asm : "—",
        reportsTo: needsAsm && manager ? manager.empCode : "—",
        mobile: draft.mobile || "Not provided",
        status: "Pending",
        placed: 0,
        target: defaultTarget,
        monthlyTargets: {
          "2026-09": 0,
          "2026-10": 0,
          "2026-11": 0,
          "2026-12": defaultTarget,
        },
        monthlyPlacements: {
          "2026-09": 0,
          "2026-10": 0,
          "2026-11": 0,
          "2026-12": 0,
        },
        scoops: 0,
        stonesUnlocked: 0,
      };
      setUsers((prev) => [created, ...prev]);
      toast.success(`${name} added. Activation is pending.`);
    }
    setDraft(null);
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
      key: "asm",
      header: "Reports to ASM",
      sortValue: (u) => u.asm,
      cell: (u) => (
        <span className={u.asm === "—" ? "text-muted-foreground" : undefined}>{u.asm}</span>
      ),
    },
    {
      key: "achievement",
      header: "Dec placed / target",
      align: "right",
      sortValue: (u) => percent(u.placed, u.target),
      exportValue: (u) => `${u.placed}/${u.target}`,
      cell: (u) => (
        <span>
          {formatNumber(u.placed)} / {formatNumber(u.target)}{" "}
          <span
            className={cn(
              "ml-1 font-semibold",
              toneTextClass(achievementTone(percent(u.placed, u.target))),
            )}
          >
            {percent(u.placed, u.target)}%
          </span>
        </span>
      ),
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
            >
              <MoreHorizontal aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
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
              <DropdownMenuItem onSelect={() => setStatus(u, "Inactive")}>
                Deactivate
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem onSelect={() => setStatus(u, "Active")}>Activate</DropdownMenuItem>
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
      header: "Dec achievement",
      align: "right",
      sortValue: (a) => percent(a.placed, a.target),
      cell: (a) => {
        const value = percent(a.placed, a.target);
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
        <Button variant="ghost" size="sm" onClick={() => onReplaceSearch({ q: a.name })}>
          View team
        </Button>
      ),
    },
  ];

  const count = (value: UserStatus) => users.filter((user) => user.status === value).length;

  return (
    <>
      <PageHeader
        title="Team & Users"
        description="Employee directory, roles, regions and ASM mapping. The directory shows a demo sample of the programme's users."
      >
        <Button onClick={() => setDraft(emptyDraft)}>
          <UserPlus aria-hidden="true" />
          Add user
        </Button>
      </PageHeader>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard
          icon={Users}
          label="Directory records"
          value={formatNumber(users.length)}
          hint={`${formatNumber(regions.reduce((sum, r) => sum + r.users, 0))} users in the programme`}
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
              searchPlaceholder="Search name, code, territory or ASM"
              query={search.q ?? ""}
              onQueryChange={(value) => setFilter("q", value)}
              initialSort={{ key: "achievement", dir: "desc" }}
              exportName="team-directory"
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
              initialSort={{ key: "achievement", dir: "desc" }}
              pageSize={12}
            />
          </SectionCard>
        </TabsContent>
      </Tabs>

      <Dialog open={Boolean(draft)} onOpenChange={(open) => (open ? undefined : setDraft(null))}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{draft?.id ? "Edit user" : "Add user"}</DialogTitle>
            <DialogDescription>
              {draft?.id
                ? "Update role, region and ASM mapping."
                : "New users stay pending until they sign in for the first time."}
            </DialogDescription>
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
            <Button onClick={saveDraft}>{draft?.id ? "Save changes" : "Add user"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
