import { LeaderboardsView } from "@/shared/components/leaderboards-view";
import { PageHeader } from "@/shared/components/page-header";
import { useStore } from "@/lib/store";

export function AsmLeaguePage() {
  const { users, activeAsmId } = useStore();
  const asmUsers = users.filter((u) => u.role === "ASM");
  const activeAsm = asmUsers.find((a) => a.id === activeAsmId) ?? asmUsers[0]!;

  return (
    <>
      <PageHeader
        title="Leaderboards"
        description={`${activeAsm.name} · ${activeAsm.territory} (${activeAsm.region}) · Read-only regional & national rankings`}
      />

      <LeaderboardsView mode="asm" asmName={activeAsm.name} asmRegion={activeAsm.region} />
    </>
  );
}
