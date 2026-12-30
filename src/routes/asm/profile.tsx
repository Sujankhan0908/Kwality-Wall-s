import { createFileRoute } from "@tanstack/react-router";

import { AsmProfilePage } from "@/asm/pages/profile-page";

export const Route = createFileRoute("/asm/profile")({
  head: () => ({
    meta: [
      { title: "Profile · SCOOP CLUB ASM" },
      {
        name: "description",
        content: "ASM profile, territory assignment, demo ASM switcher, and nudge history.",
      },
    ],
  }),
  component: AsmProfilePage,
});
