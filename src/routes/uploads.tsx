import { createFileRoute } from "@tanstack/react-router";

import { UploadsPage } from "@/ho/pages/uploads-page";

const title = "Data Uploads";
const description = "Manage programme data imports and monitor upload activity.";

export const Route = createFileRoute("/uploads")({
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
  component: UploadsPage,
});
