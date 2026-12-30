import { createFileRoute } from "@tanstack/react-router";

import { LoginPage } from "@/shared/pages/login-page";

export const Route = createFileRoute("/login")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string } => {
    const redirect = search["redirect"];
    return typeof redirect === "string" ? { redirect } : {};
  },
  head: () => ({
    meta: [
      { title: "Sign In · SCOOP CLUB" },
      { name: "description", content: "Sign in to Kwality Wall's Scoop Club dashboard." },
    ],
  }),
  component: LoginRoute,
});

function LoginRoute() {
  const { redirect } = Route.useSearch();
  return <LoginPage redirectTo={redirect} />;
}
