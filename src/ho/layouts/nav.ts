import {
  CloudUpload,
  FileBarChart,
  Gamepad2,
  Gift,
  LayoutDashboard,
  PackageCheck,
  Settings,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: readonly NavItem[];
}

export const navGroups: readonly NavGroup[] = [
  {
    label: "Monitor",
    items: [
      { title: "Overview", url: "/", icon: LayoutDashboard },
      { title: "Reports", url: "/reports", icon: FileBarChart },
    ],
  },
  {
    label: "People and data",
    items: [
      { title: "Team & Users", url: "/team", icon: Users },
      { title: "Data Uploads", url: "/uploads", icon: CloudUpload },
    ],
  },
  {
    label: "Programme",
    items: [
      { title: "Scoop Rules", url: "/rules", icon: SlidersHorizontal },
      { title: "Engagement Games", url: "/games", icon: Gamepad2 },
    ],
  },
  {
    label: "Rewards",
    items: [
      { title: "Rewards Catalogue", url: "/rewards", icon: Gift },
      { title: "Redemptions", url: "/redemptions", icon: PackageCheck },
    ],
  },
];

export const settingsNavItem: NavItem = { title: "Settings", url: "/settings", icon: Settings };

export const navItems: readonly NavItem[] = [
  ...navGroups.flatMap((group) => group.items),
  settingsNavItem,
];
