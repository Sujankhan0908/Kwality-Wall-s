import { createFileRoute } from "@tanstack/react-router";

import { RegionsPage } from "@/ho/pages/regions-page";

export const Route = createFileRoute("/regions")({
  head: () => ({
    meta: [
      { title: "Regions · SCOOP CLUB HO Admin" },
      {
        name: "description",
        content: "Regional performance, targets and comparisons across the six SCOOP CLUB regions.",
      },
      { property: "og:title", content: "Regions · SCOOP CLUB HO Admin" },
      {
        property: "og:description",
        content: "Regional performance, targets and comparisons across the six SCOOP CLUB regions.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RegionsPage,
});
