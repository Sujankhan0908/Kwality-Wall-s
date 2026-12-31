import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ChevronDown, LogOut } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/lib/auth-context";
import { useStore } from "@/lib/store";

import { navItems } from "./nav";

export function TopBar() {
  const pathname = useRouterState({ select: (router) => router.location.pathname });
  const navigate = useNavigate();
  const { settings } = useStore();
  const { currentUser, signOut } = useAuth();
  const current = navItems.find(
    (item) =>
      item.url === pathname || (item.url === "/reports" && pathname.startsWith("/reports/")),
  );
  const displayName = currentUser?.name ?? settings.adminName;
  const initials = displayName
    .split(" ")
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-2.5 border-b bg-card/95 px-4 backdrop-blur md:px-6">
      <SidebarTrigger aria-label="Toggle sidebar" />
      <div className="hidden min-w-0 items-center gap-2 text-sm md:flex">
        <span className="text-muted-foreground">HO Admin</span>
        <span className="text-muted-foreground" aria-hidden="true">
          /
        </span>
        <span className="truncate font-semibold">{current?.title ?? "Page"}</span>
      </div>

      <div className="ml-auto flex items-center gap-2.5">
        <span className="hidden rounded-full border border-dashed px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground lg:inline">
          Demo data
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Account menu"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-foreground text-xs font-bold text-background">
                {initials || "HO"}
              </span>
              <span className="hidden text-left leading-tight xl:block">
                <span className="block text-sm font-semibold">{displayName}</span>
                <span className="block text-[11px] text-muted-foreground">HO Administrator</span>
              </span>
              <ChevronDown
                className="hidden size-4 text-muted-foreground xl:block"
                aria-hidden="true"
              />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <span className="block">{displayName}</span>
              <span className="block text-xs font-normal text-muted-foreground">
                HO Administrator · {settings.adminEmail}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate({ to: "/settings" })}>
              Settings
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => {
                signOut();
                navigate({ to: "/login" });
              }}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="mr-2 size-4" aria-hidden="true" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
