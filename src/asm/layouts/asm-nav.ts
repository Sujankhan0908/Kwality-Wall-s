import { Download, Home, Trophy, UserCircle, Users } from "lucide-react";

export const asmNavItems = [
  { title: "Dashboard", url: "/asm/dashboard", icon: Home },
  { title: "Team Members", url: "/asm/team", icon: Users },
  { title: "Leaderboards", url: "/asm/league", icon: Trophy },
  { title: "Exports", url: "/asm/exports", icon: Download },
  { title: "Profile", url: "/asm/profile", icon: UserCircle },
] as const;
