import { Link, useRouterState } from "@tanstack/react-router";

import { BrandMark } from "@/components/brand-mark";
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarHeader,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar,
} from "@/components/ui/sidebar";
import { formatNumber, percent } from "@/lib/format";
import { useStore } from "@/lib/store";

import { navItems } from "./nav";

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const pathname = useRouterState({ select: (router) => router.location.pathname });
  const { regions } = useStore();
  const placements = regions.reduce((sum, r) => sum + r.season.placements, 0);
  const plan = regions.reduce((sum, r) => sum + r.season.target, 0);

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center border-b px-3">
        <Link to="/" className="flex items-center gap-3 rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring" aria-label="SCOOP CLUB home">
          <BrandMark className={collapsed ? "size-8" : undefined} />
          {collapsed ? null : (
            <span className="min-w-0 leading-tight">
              <span className="block text-[15px] font-extrabold tracking-tight text-foreground">SCOOP CLUB</span>
              <span className="block text-[11px] font-medium text-muted-foreground">Kwality Wall's · HO Admin</span>
            </span>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-1">
              {navItems.map((item) => {
                const active = pathname === item.url;
                return (
                  <SidebarMenuItem key={item.url}>
                    <SidebarMenuButton asChild isActive={active} tooltip={item.title} className="h-9 font-medium data-[active=true]:font-semibold">
                      <Link to={item.url} onClick={() => setOpenMobile(false)} aria-current={active ? "page" : undefined}>
                        <item.icon aria-hidden="true" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      {collapsed ? null : (
        <SidebarFooter className="p-3">
          <div className="rounded-lg border bg-background p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Season plan</p>
            <p className="mt-1 text-sm font-semibold text-foreground tabular-nums">
              {formatNumber(placements)} <span className="font-medium text-muted-foreground">/ {formatNumber(plan)}</span>
            </p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary" style={{ width: `${percent(placements, plan)}%` }} />
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">{percent(placements, plan)}% of plan · demo data</p>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
