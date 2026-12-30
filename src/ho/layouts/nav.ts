import {
  CloudUpload,
  FileBarChart,
  Gamepad2,
  Gift,
  LayoutDashboard,
  Map,
  Megaphone,
  PackageCheck,
  Settings,
  SlidersHorizontal,
  Users,
  Wallet,
} from "lucide-react";

export const navItems = [
  { title: "Overview", url: "/", icon: LayoutDashboard },
  { title: "Regions", url: "/regions", icon: Map },
  { title: "Team & Users", url: "/team", icon: Users },
  { title: "Data Uploads", url: "/uploads", icon: CloudUpload },
  { title: "Scoops Management", url: "/scoops", icon: Wallet },
  { title: "Rewards Catalogue", url: "/rewards", icon: Gift },
  { title: "Redemptions", url: "/redemptions", icon: PackageCheck },
  { title: "Scoop Rules", url: "/rules", icon: SlidersHorizontal },
  { title: "Engagement Games", url: "/games", icon: Gamepad2 },
  { title: "Broadcasts", url: "/broadcasts", icon: Megaphone },
  { title: "Reports", url: "/reports", icon: FileBarChart },
  { title: "Settings", url: "/settings", icon: Settings },
] as const;
