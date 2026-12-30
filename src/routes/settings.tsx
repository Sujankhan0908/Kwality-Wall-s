import { createFileRoute } from "@tanstack/react-router";

import { SettingsPage } from "@/ho/pages/settings-page";

const title = "Settings";
const description =
  "Manage programme configuration, administrator preferences and dashboard settings.";

export const Route = createFileRoute("/settings")({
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
  component: SettingsPage,
});
