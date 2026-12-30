import { createFileRoute } from "@tanstack/react-router";

import { AsmLeaguePage } from "@/asm/pages/league-page";

export const Route = createFileRoute("/asm/league")({
  head: () => ({
    meta: [
      { title: "League Standing · SCOOP CLUB ASM" },
      {
        name: "description",
        content: "ASM league leaderboard, position, and reward-zone progress.",
      },
    ],
  }),
  component: AsmLeaguePage,
});
