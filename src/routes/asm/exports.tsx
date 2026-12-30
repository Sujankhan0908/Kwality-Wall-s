import { createFileRoute } from "@tanstack/react-router";

import { AsmExportsPage } from "@/asm/pages/exports-page";

export const Route = createFileRoute("/asm/exports")({
  head: () => ({
    meta: [
      { title: "Exports · SCOOP CLUB ASM" },
      { name: "description", content: "Export filtered ASM territory reports to CSV." },
    ],
  }),
  component: AsmExportsPage,
});
