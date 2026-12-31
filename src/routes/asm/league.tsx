import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/asm/league")({
  beforeLoad: () => {
    throw redirect({ to: "/asm" });
  },
});
