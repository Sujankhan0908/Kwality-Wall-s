import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/asm/profile")({
  beforeLoad: () => {
    throw redirect({ to: "/asm" });
  },
});
