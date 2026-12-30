import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Bell, ChevronDown, LogOut, Search } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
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

const alerts = [
  { title: "Data dump processed", detail: "4,812 users refreshed · 0 errors", time: "Tue, 10:30" },
  {
    title: "Air cooler 55L is out of stock",
    detail: "Hidden from the catalogue",
    time: "Sun, 09:12",
  },
];

export function TopBar() {
  const pathname = useRouterState({ select: (router) => router.location.pathname });
  const navigate = useNavigate();
  const { users, settings } = useStore();
  const { currentUser, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const current = navItems.find((item) => item.url === pathname);
  const displayName = currentUser?.name ?? settings.adminName;
  const initials = displayName
    .split(" ")
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join("")
    .toUpperCase();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="ml-auto flex h-9 min-w-0 flex-1 sm:max-w-xs cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 text-sm text-muted-foreground transition-colors hover:border-input hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Search className="size-4" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-left">Search pages and people</span>
        <kbd className="hidden rounded border bg-card px-1.5 text-[10px] font-semibold lg:inline">
          Ctrl K
        </kbd>
      </button>

      <span className="hidden rounded-full border border-dashed px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground lg:inline">
        Demo data
      </span>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative shrink-0"
            aria-label="Notifications"
          >
            <Bell aria-hidden="true" />
            <span
              className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-card"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80">
          <DropdownMenuLabel>Notifications</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {alerts.map((alert) => (
            <DropdownMenuItem key={alert.title} className="flex flex-col items-start gap-0.5 py-2">
              <span className="text-sm font-semibold">{alert.title}</span>
              <span className="text-xs text-muted-foreground">{alert.detail}</span>
              <span className="text-[11px] text-muted-foreground">{alert.time}</span>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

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

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Search pages and people" />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>
          <CommandGroup heading="Pages">
            {navItems.map((item) => (
              <CommandItem
                key={item.url}
                value={item.title}
                onSelect={() => {
                  setOpen(false);
                  navigate({ to: item.url });
                }}
              >
                <item.icon aria-hidden="true" />
                {item.title}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="People">
            {users.slice(0, 40).map((user) => (
              <CommandItem
                key={user.id}
                value={`${user.name} ${user.empCode} ${user.role}`}
                onSelect={() => {
                  setOpen(false);
                  navigate({ to: "/team", search: { q: user.name } });
                }}
              >
                <span className="font-medium">{user.name}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {user.role} · {user.region}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </header>
  );
}
