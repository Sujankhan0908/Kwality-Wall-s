import { Link, useRouterState } from "@tanstack/react-router";

import { BrandMark } from "@/shared/components/brand-mark";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { asmNavItems } from "./asm-nav";

export function AsmSidebar() {
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const pathname = useRouterState({ select: (router) => router.location.pathname });

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-14 justify-center border-b px-3">
        <Link
          to="/asm/dashboard"
          className="flex items-center gap-3 rounded-md focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          aria-label="SCOOP CLUB ASM home"
        >
          <BrandMark variant="red" className={collapsed ? "h-5" : undefined} />
          {collapsed ? null : (
            <span className="min-w-0 leading-tight">
              <span className="block text-[15px] font-extrabold tracking-tight text-foreground">
                SCOOP CLUB
              </span>
              <span className="block text-[11px] font-medium text-muted-foreground">
                Kwality Wall's · ASM
              </span>
            </span>
          )}
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu className="gap-0.5">
              {asmNavItems.map((item) => {
                const active =
                  pathname === item.url || (item.url === "/asm/dashboard" && pathname === "/asm");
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
      </SidebarContent>

      {collapsed ? null : (
        <SidebarFooter className="p-3">
          <div className="flex flex-col items-center rounded-xl border border-primary/15 bg-[#FFF5F7] px-3 py-2.5 text-center">
            <img
              src="/assets/branding/bowl-3-scoops-cell.svg"
              alt="Three-scoop ice cream bowl"
              width={230}
              height={230}
              className="h-20 w-20 select-none rounded-lg object-contain"
            />
            <p className="mt-1.5 text-xs font-bold italic text-primary">Together We Scoop More!</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">ASM View · Shared Demo Data</p>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
