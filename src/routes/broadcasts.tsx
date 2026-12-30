import { createFileRoute } from "@tanstack/react-router";

import { BroadcastsPage } from "@/ho/pages/broadcasts-page";

const title = "Broadcasts";
const subtitle = "Manage employee communications, Game Day alerts, and campaign announcements.";

export const Route = createFileRoute("/broadcasts")({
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
  component: BroadcastsPage,
});
