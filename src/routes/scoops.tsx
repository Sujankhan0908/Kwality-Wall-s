import { createFileRoute } from "@tanstack/react-router";

import { ScoopsPage } from "@/ho/pages/scoops-page";

const title = "Scoops Management";
const description =
  "Monitor Scoops issued, redeemed, adjusted, and outstanding across the Scoop Club programme.";

export const Route = createFileRoute("/scoops")({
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
  component: ScoopsPage,
});
