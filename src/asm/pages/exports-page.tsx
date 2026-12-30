import { CheckCircle2, Download, FileSpreadsheet, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { FilterSelect } from "@/shared/components/filter-select";
import { PageHeader } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { StatusBadge } from "@/shared/components/status-badge";
import { Button } from "@/components/ui/button";
import { downloadCsv } from "@/lib/export";
import { formatNumber, percent } from "@/lib/format";
import { useStore } from "@/lib/store";

export function AsmExportsPage() {
  const { users, activeAsmId } = useStore();
  const asmUsers = useMemo(() => users.filter((u) => u.role === "ASM"), [users]);
  const activeAsm = asmUsers.find((a) => a.id === activeAsmId) ?? asmUsers[0]!;

  const [roleFilter, setRoleFilter] = useState("all");
  const [lastExport, setLastExport] = useState<{ name: string; count: number } | null>(null);

  const asmTeam = useMemo(
    () =>
      users.filter(
        (u) =>
          u.asm === activeAsm.name &&
          (u.role === "CSO / SE / CSE" || u.role === "RSSM" || u.role === "BDA") &&
          (roleFilter === "all" || u.role === roleFilter),
      ),
    [users, activeAsm.name, roleFilter],
  );

  const slug = activeAsm.territory.toLowerCase().replace(/\s+/g, "-");

  const exportTeamPerformance = () => {
    downloadCsv(
      `asm-${slug}-team-performance`,
      [
        "Employee Name",
        "Employee Code",
        "Role",
        "Territory",
        "Dec Placed",
        "Dec Target",
        "Achievement %",
        "Season Placed",
        "Season Target",
        "Stones",
        "Scoops Balance",
      ],
      asmTeam.map((u) => [
        u.name,
        u.empCode,
        u.role,
        u.territory,
        u.placed,
        u.target,
        percent(u.placed, u.target),
        u.seasonPlaced ?? Math.round(u.placed * 2.4),
        u.seasonTarget ?? u.target * 3,
        `${u.stonesUnlocked ?? 0}/3`,
        u.scoops,
      ]),
    );
    setLastExport({ name: "Team Performance Report", count: asmTeam.length });
    toast.success(`Exported Team Performance Report (${asmTeam.length} records).`);
  };

  return (
    <>
      <PageHeader
        title="Exports"
        description={`Export filtered CSV reports for ${activeAsm.name} · ${activeAsm.territory} (${activeAsm.region}).`}
      >
        <StatusBadge
          tone="neutral"
          dot={false}
          className="border border-dashed bg-card px-2.5 py-1"
        >
          Scope: {activeAsm.territory}
        </StatusBadge>
      </PageHeader>

      {lastExport ? (
        <div className="mb-4 flex items-center gap-2.5 rounded-xl border bg-success-soft px-4 py-3 text-xs font-medium text-success">
          <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
          <span>
            Exported <strong>{lastExport.name}</strong> ({formatNumber(lastExport.count)} records)
            to CSV.
          </span>
        </div>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard
          title="1. Team Performance Report"
          description="Targets, placements, achievement %, Stones unlocked, and Scoops balances for your territory team."
        >
          <div className="space-y-3">
            <FilterSelect
              label="Filter by Role"
              value={roleFilter}
              onChange={setRoleFilter}
              options={[
                { value: "all", label: "All Roles" },
                { value: "CSO / SE / CSE", label: "CSO / SE / CSE" },
                { value: "RSSM", label: "RSSM" },
                { value: "BDA", label: "BDA" },
              ]}
              className="w-full"
            />
            <div className="flex items-center justify-between rounded-lg border bg-[#F5F5F5] px-3 py-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <Users className="size-3.5" aria-hidden="true" />
                Records ready to export
              </span>
              <span className="font-bold tabular-nums">{formatNumber(asmTeam.length)}</span>
            </div>
            <Button className="w-full" onClick={exportTeamPerformance}>
              <Download aria-hidden="true" />
              Export CSV ({asmTeam.length})
            </Button>
          </div>
        </SectionCard>

        <SectionCard
          title="Export Scope Info"
          description="All exports are generated in the browser from shared mock data."
        >
          <div className="flex items-start gap-3 rounded-lg border bg-[#F5F5F5] p-3 text-xs text-muted-foreground">
            <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            <p>
              Exports include only records within{" "}
              <strong className="text-foreground">{activeAsm.territory}</strong> ({activeAsm.region}
              ). Switch the active ASM in Profile or the top bar to export another territory.
            </p>
          </div>
        </SectionCard>
      </div>
    </>
  );
}
