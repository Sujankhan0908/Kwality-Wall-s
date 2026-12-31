import { useNavigate } from "@tanstack/react-router";
import { Calendar, ChevronDown, LogOut, MapPin } from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { isDemoModeEnabled, useAuth } from "@/lib/auth-context";
import { formatDisplayDate } from "@/lib/format";
import { useStore } from "@/lib/store";

function formatDataAsOf(raw: string): string {
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return formatDisplayDate(trimmed);
  }
  const match =
    /(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?:\s+(\d{4}))?/i.exec(trimmed);
  if (match) {
    const day = Number(match[1]);
    const month = match[2]!.charAt(0).toUpperCase() + match[2]!.slice(1, 3).toLowerCase();
    const year = match[3] ?? String(new Date().getFullYear());
    return `${day} ${month} ${year}`;
  }
  return trimmed;
}

export function AsmTopBar() {
  const navigate = useNavigate();
  const { currentUser, signOut } = useAuth();
  const { users, uploads, activeAsmId, setActiveAsmId, settings } = useStore();
  const asmUsers = users.filter((u) => u.role === "ASM");
  const activeAsm = asmUsers.find((a) => a.id === activeAsmId) ?? asmUsers[0]!;
  const lastUpload = uploads.find((u) => u.status !== "Failed");
  const dataAsOf = formatDataAsOf(lastUpload?.date ?? settings.lastSuccessfulRefresh);
  const showDemoSwitcher = currentUser?.role === "ASM" && isDemoModeEnabled();
  const initials = activeAsm.name
    .split(" ")
    .map((p) => p.charAt(0))
    .slice(0, 2)
    .join("");

  return (
    <header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center gap-2.5 border-b bg-white/95 px-4 py-1.5 backdrop-blur md:px-6">
      <SidebarTrigger aria-label="Toggle sidebar" />

      <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 text-sm">
        <div className="flex items-center gap-1.5">
          <MapPin className="size-3.5 text-primary" aria-hidden="true" />
          <span className="font-semibold">{activeAsm.region}</span>
          <span className="text-muted-foreground">· Territory: {activeAsm.territory}</span>
        </div>

        <div className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex">
          <Calendar className="size-3.5" aria-hidden="true" />
          <span>Data as of {dataAsOf}</span>
        </div>
      </div>

      <div className="ml-auto flex items-center gap-2">
        <span className="hidden rounded-full border border-dashed px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground md:inline">
          Demo data
        </span>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex shrink-0 cursor-pointer items-center gap-2 rounded-lg p-1 pr-2 transition-colors hover:bg-accent focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="ASM account menu"
            >
              <span className="inline-flex size-8 items-center justify-center rounded-full bg-primary text-xs font-bold text-white">
                {initials}
              </span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-semibold">{activeAsm.name}</span>
                <span className="block text-[11px] text-muted-foreground">
                  ASM · {activeAsm.region}
                </span>
              </span>
              <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-64">
            <DropdownMenuLabel>
              <span className="block">{activeAsm.name}</span>
              <span className="block text-xs font-normal text-muted-foreground">
                ASM · {activeAsm.region} ({activeAsm.territory})
              </span>
            </DropdownMenuLabel>
            {showDemoSwitcher ? (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Switch Active ASM (Demo)
                </DropdownMenuLabel>
                <div className="max-h-56 overflow-y-auto">
                  {asmUsers.map((asm) => (
                    <DropdownMenuItem
                      key={asm.id}
                      onSelect={() => setActiveAsmId(asm.id)}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{asm.name}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {asm.territory} · {asm.region}
                        </p>
                      </div>
                      {asm.id === activeAsm.id ? (
                        <span className="text-xs font-semibold text-primary">Active</span>
                      ) : null}
                    </DropdownMenuItem>
                  ))}
                </div>
              </>
            ) : null}
            <DropdownMenuSeparator />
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
