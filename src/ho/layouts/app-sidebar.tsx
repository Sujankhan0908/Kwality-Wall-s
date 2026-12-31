import { Link, useRouterState } from "@tanstack/react-router";

import { BrandMark } from "@/shared/components/brand-mark";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

import { navGroups, settingsNavItem } from "./nav";

export function AppSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const pathname = useRouterState({ select: (router) => router.location.pathname });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b px-3">
        <Link
          to="/"
          className="flex items-center gap-3 rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="SCOOP CLUB home"
        >
          <BrandMark variant="red" className={collapsed ? "h-5" : undefined} />
          {collapsed ? null : (
            <span className="min-w-0 leading-tight">
              <span className="block text-[15px] font-extrabold tracking-tight text-foreground">
                SCOOP CLUB
              </span>
              <span className="block text-[11px] font-medium text-muted-foreground">
                Kwality Wall's · HO Admin
              </span>
            </span>
          )}
        </Link>
      </SidebarHeader>
      <SidebarContent className="flex flex-col">
        {navGroups.map((group) => (
          <SidebarGroup key={group.label} className="py-1.5">
            {collapsed ? null : (
              <SidebarGroupLabel className="h-6 px-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </SidebarGroupLabel>
            )}
            <SidebarGroupContent>
              <SidebarMenu className="gap-0.5">
                {group.items.map((item) => {
                  const active =
                    pathname === item.url ||
                    (item.url === "/reports" && pathname.startsWith("/reports/"));
                  return (
                    <SidebarMenuItem key={item.url}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.title}
                        className="h-8 font-medium data-[active=true]:font-semibold"
                      >
                        <Link
                          to={item.url}
                          onClick={() => setOpenMobile(false)}
                          aria-current={active ? "page" : undefined}
                        >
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
        ))}

        <div className="mt-auto space-y-2.5 px-2 pb-3 pt-2">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton
                asChild
                isActive={pathname === settingsNavItem.url}
                tooltip={settingsNavItem.title}
                className="h-8 font-medium data-[active=true]:font-semibold"
              >
                <Link
                  to={settingsNavItem.url}
                  onClick={() => setOpenMobile(false)}
                  aria-current={pathname === settingsNavItem.url ? "page" : undefined}
                >
                  <settingsNavItem.icon aria-hidden="true" />
                  <span>{settingsNavItem.title}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
          {collapsed ? null : (
            <div className="flex flex-col items-center rounded-xl border border-primary/15 bg-[#FFF5F7] px-3 py-2.5 text-center">
              <img
                src="/assets/branding/bowl-3-scoops-cell.svg"
                alt="Three-scoop ice cream bowl"
                width={230}
                height={230}
                className="h-20 w-20 select-none rounded-lg object-contain"
              />
              <p className="mt-1.5 text-xs font-bold italic text-primary">
                Together We Scoop More!
              </p>
            </div>
          )}
        </div>
      </SidebarContent>
    </Sidebar>
  );
}
