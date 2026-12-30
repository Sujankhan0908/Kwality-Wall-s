import { createFileRoute } from "@tanstack/react-router";

import { RewardsPage } from "@/ho/pages/rewards-page";

const title = "Rewards Catalogue";
const subtitle = "Manage the rewards available to Scoop Club members.";

export const Route = createFileRoute("/rewards")({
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
  component: RewardsPage,
});
