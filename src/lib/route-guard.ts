import { redirect } from "@tanstack/react-router";
import { toast } from "sonner";

import { getStoredSession, type AuthRole, type AuthUser } from "@/lib/auth-context";

export function isAsmPath(pathname: string): boolean {
  return pathname === "/asm" || pathname.startsWith("/asm/");
}

export function getHomePathForRole(role: AuthRole): "/" | "/asm" {
  return role === "ASM" ? "/asm" : "/";
}

export function canRoleAccessPath(role: AuthRole, path: string): boolean {
  const pathname = path.split("?")[0] ?? path;
  if (pathname === "/login" || pathname === "/broadcasts") return false;
  if (role === "ASM") {
    return isAsmPath(pathname);
  }
  return !isAsmPath(pathname);
}

export function sanitizeRedirectTarget(role: AuthRole, redirectParam?: string): string {
  if (!redirectParam) return getHomePathForRole(role);
  if (!redirectParam.startsWith("/") || redirectParam.startsWith("//")) {
    return getHomePathForRole(role);
  }
  return canRoleAccessPath(role, redirectParam) ? redirectParam : getHomePathForRole(role);
}

export function enforceRouteAccess(
  pathname: string,
  href: string,
  userOverride?: AuthUser | null,
): void {
  if (typeof window === "undefined" && userOverride === undefined) {
    return;
  }

  const user = userOverride !== undefined ? userOverride : getStoredSession();
  const isLogin = pathname === "/login";

  if (!user) {
    if (!isLogin) {
      throw redirect({
        to: "/login",
        search: { redirect: href },
      });
    }
    return;
  }

  if (isLogin) {
    throw redirect({ to: getHomePathForRole(user.role) });
  }

  if (user.role === "ASM" && !isAsmPath(pathname)) {
    toast.error("You don't have access to that page");
    throw redirect({ to: "/asm" });
  }

  if (pathname === "/broadcasts") {
    throw redirect({ to: "/" });
  }
}
