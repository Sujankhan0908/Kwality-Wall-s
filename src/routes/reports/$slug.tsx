import { createFileRoute } from "@tanstack/react-router";

import { ReportDetailPage, REPORT_DEFINITIONS } from "@/ho/pages/reports-page";

export const Route = createFileRoute("/reports/$slug")({
  head: ({ params }) => {
    const report = REPORT_DEFINITIONS.find((r) => r.slug === params.slug);
    const title = report ? `${report.title} · Reports` : "Reports";
    return {
      meta: [
        { title: `${title} · SCOOP CLUB HO Admin` },
        {
          name: "description",
          content: report?.description ?? "View and export programme report data.",
        },
      ],
    };
  },
  component: ReportDetailRoute,
});

function ReportDetailRoute() {
  const { slug } = Route.useParams();
  return <ReportDetailPage slug={slug} />;
}
