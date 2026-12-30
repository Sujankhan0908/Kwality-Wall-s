import { createFileRoute } from "@tanstack/react-router";

import { GamesPage } from "@/ho/pages/games-page";

export const Route = createFileRoute("/games")({
  head: () => ({
    meta: [
      { title: "Engagement Games · SCOOP CLUB HO Admin" },
      {
        name: "description",
        content:
          "Schedule Spin the Wheel, Scratch Card, and Mystery Box game days and view game reports.",
      },
      { property: "og:title", content: "Engagement Games · SCOOP CLUB HO Admin" },
      {
        property: "og:description",
        content:
          "Schedule Spin the Wheel, Scratch Card, and Mystery Box game days and view game reports.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GamesPage,
});
