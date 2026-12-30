import { createFileRoute } from "@tanstack/react-router";

import { RulesPage } from "@/ho/pages/rules-page";

const title = "Scoop Rules";
const subtitle = "Configure how Scoop Club members earn and use Scoops.";

export const Route = createFileRoute("/rules")({
  head: () => ({
    meta: [
      { title: `${title} · SCOOP CLUB HO Admin` },
      { name: "description", content: subtitle },
      { property: "og:title", content: `${title} · SCOOP CLUB HO Admin` },
      { property: "og:description", content: subtitle },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RulesPage,
});
