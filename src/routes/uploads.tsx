import { createFileRoute } from "@tanstack/react-router";

import { SectionPending } from "@/components/section-pending";

const title = "Data Uploads";
const description = "Excel and CSV uploads, upload history, processing status and error reports.";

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
  component: Page,
});

function Page() {
  return <SectionPending title={title} description={description} />;
}
