import { createFileRoute } from "@tanstack/react-router";

import { ReportsPage } from "@/ho/pages/reports-page";

const title = "Reports";
const description = "Programme performance, Scoops liability, and reward redemptions.";

export const Route = createFileRoute("/reports")({
  head: () => ({
    meta: [
      { title: `${title} · SCOOP CLUB HO Admin` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · SCOOP CLUB HO Admin` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReportsPage,
});
