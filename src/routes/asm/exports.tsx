import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/asm/exports")({
  beforeLoad: () => {
    throw redirect({ to: "/asm" });
  },
});
