import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { TeamPage } from "@/ho/pages/team-page";

const searchSchema = z.object({
  q: z.string().optional(),
  role: z.string().optional(),
  region: z.string().optional(),
  asm: z.string().optional(),
  status: z.string().optional(),
  period: z.string().optional(),
});

export const Route = createFileRoute("/team")({
  validateSearch: searchSchema,
  head: () => ({
    meta: [
      { title: "Team & Users · SCOOP CLUB HO Admin" },
      {
        name: "description",
        content:
          "Employee directory, roles, regions and ASM mapping for the SCOOP CLUB rewards programme.",
      },
      { property: "og:title", content: "Team & Users · SCOOP CLUB HO Admin" },
      {
        property: "og:description",
        content:
          "Employee directory, roles, regions and ASM mapping for the SCOOP CLUB rewards programme.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TeamRoute,
});

function TeamRoute() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <TeamPage
      search={search}
      onSearchChange={(updater) => navigate({ to: ".", search: updater, replace: true })}
      onReplaceSearch={(next) => navigate({ to: ".", search: next, replace: true })}
    />
  );
}
