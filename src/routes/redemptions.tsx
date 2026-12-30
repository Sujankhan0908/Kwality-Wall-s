import { createFileRoute } from "@tanstack/react-router";

import { RedemptionsPage } from "@/ho/pages/redemptions-page";

export const Route = createFileRoute("/redemptions")({
  head: () => ({
    meta: [
      { title: "Redemptions · SCOOP CLUB HO Admin" },
      {
        name: "description",
        content:
          "Track voucher and physical gift redemptions, TDS deductions, and delivery status updates.",
      },
      { property: "og:title", content: "Redemptions · SCOOP CLUB HO Admin" },
      {
        property: "og:description",
        content:
          "Track voucher and physical gift redemptions, TDS deductions, and delivery status updates.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: RedemptionsPage,
});
