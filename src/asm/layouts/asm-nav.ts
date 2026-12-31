import { Home, Users } from "lucide-react";

export const asmNavItems = [
  { title: "Dashboard", url: "/asm/dashboard", icon: Home },
  { title: "Team Members", url: "/asm/team", icon: Users },
] as const;
