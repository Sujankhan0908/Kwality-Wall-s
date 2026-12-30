import { createFileRoute } from "@tanstack/react-router";

import { AsmDashboardPage } from "@/asm/pages/asm-dashboard-page";

export const Route = createFileRoute("/asm/")({
  head: () => ({
    meta: [
      { title: "ASM Dashboard · SCOOP CLUB ASM" },
      {
        name: "description",
        content: "Area Sales Manager team performance, placements, and league standing.",
      },
    ],
  }),
  component: AsmDashboardPage,
});
