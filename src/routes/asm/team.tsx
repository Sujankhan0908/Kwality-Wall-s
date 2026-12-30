import { createFileRoute } from "@tanstack/react-router";

import { AsmTeamPage } from "@/asm/pages/team-page";

export const Route = createFileRoute("/asm/team")({
  head: () => ({
    meta: [
      { title: "Team Members · SCOOP CLUB ASM" },
      {
        name: "description",
        content: "ASM field team directory, targets, billing, and member details.",
      },
    ],
  }),
  component: AsmTeamPage,
});
