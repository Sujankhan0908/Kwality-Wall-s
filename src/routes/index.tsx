import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { OverviewPage } from "@/ho/pages/overview-page";

const searchSchema = z.object({
  period: z.string().optional(),
  region: z.string().optional(),
});

export const Route = createFileRoute("/")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "National overview · SCOOP CLUB HO Admin" },
      {
        name: "description",
        content:
          "National placements, Scoops issued and outstanding liability for the SCOOP CLUB rewards programme.",
      },
      { property: "og:title", content: "National overview · SCOOP CLUB HO Admin" },
      {
        property: "og:description",
        content:
          "National placements, Scoops issued and outstanding liability for the SCOOP CLUB rewards programme.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: OverviewRoute,
});

function OverviewRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <OverviewPage
      search={search}
      onSearchChange={(updater) => navigate({ to: ".", search: updater, replace: true })}
    />
  );
}
