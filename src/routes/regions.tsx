import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/regions")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
