import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useNavigate,
  useRouter,
  useRouterState,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { toast } from "sonner";

import { AsmSidebar } from "@/asm/layouts/asm-sidebar";
import { AsmTopBar } from "@/asm/layouts/asm-top-bar";
import { AppSidebar } from "@/ho/layouts/app-sidebar";
import { TopBar } from "@/ho/layouts/top-bar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider, useAuth } from "@/lib/auth-context";
import { enforceRouteAccess, getHomePathForRole, isAsmPath } from "@/lib/route-guard";
import { StoreProvider } from "@/lib/store";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "SCOOP CLUB · HO Admin" },
      {
        name: "description",
        content:
          "Head Office admin dashboard for SCOOP CLUB, the Kwality Wall's employee rewards programme.",
      },
      { name: "author", content: "SCOOP CLUB" },
      { property: "og:title", content: "SCOOP CLUB · HO Admin" },
      {
        property: "og:description",
        content:
          "Head Office admin dashboard for SCOOP CLUB, the Kwality Wall's employee rewards programme.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/assets/branding/kwality-walls-red.png", type: "image/png" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap",
      },
    ],
  }),
  beforeLoad: ({ location }) => {
    enforceRouteAccess(location.pathname, location.href);
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <StoreProvider>
        <AuthProvider>
          <RootContent />
          <Toaster position="bottom-right" richColors />
        </AuthProvider>
      </StoreProvider>
    </QueryClientProvider>
  );
}

function RootContent() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { pathname, href } = useRouterState({
    select: (router) => ({
      pathname: router.location.pathname,
      href: router.location.href,
    }),
  });
  const [hydrated, setHydrated] = useState(false);

  const isLogin = pathname === "/login";
  const isAsm = isAsmPath(pathname);

  useEffect(() => {
    setHydrated(true);
  }, []);

  const needsLoginRedirect = hydrated && !isLogin && !currentUser;
  const needsHomeRedirect = hydrated && isLogin && Boolean(currentUser);
  const needsAsmAccessRedirect = hydrated && currentUser?.role === "ASM" && !isAsm;
  const needsRetiredHoRedirect =
    hydrated &&
    currentUser?.role === "HO" &&
    (pathname === "/broadcasts" || pathname === "/scoops");

  useEffect(() => {
    if (!hydrated) return;
    if (needsLoginRedirect) {
      void navigate({ to: "/login", search: { redirect: href }, replace: true });
      return;
    }
    if (needsHomeRedirect && currentUser) {
      void navigate({ to: getHomePathForRole(currentUser.role), replace: true });
      return;
    }
    if (needsAsmAccessRedirect) {
      toast.error("You don't have access to that page");
      void navigate({ to: "/asm", replace: true });
      return;
    }
    if (needsRetiredHoRedirect) {
      void navigate({ to: "/", replace: true });
    }
  }, [
    hydrated,
    needsLoginRedirect,
    needsHomeRedirect,
    needsAsmAccessRedirect,
    needsRetiredHoRedirect,
    currentUser,
    href,
    navigate,
  ]);

  // Never render protected dashboard routes on SSR, before hydration, or when unauthenticated/unauthorized
  if (
    !hydrated ||
    needsLoginRedirect ||
    needsHomeRedirect ||
    needsAsmAccessRedirect ||
    needsRetiredHoRedirect
  ) {
    return <div className="min-h-screen w-full bg-background" />;
  }

  if (isLogin) {
    return <Outlet />;
  }

  return (
    <SidebarProvider>
      <div
        className={
          isAsm
            ? "flex min-h-screen w-full overflow-x-hidden bg-[#FFFFFF] text-[#222222] [--background:#ffffff] [--foreground:#222222] [--muted:#f5f5f5] [--muted-foreground:#737373]"
            : "flex min-h-screen w-full overflow-x-hidden"
        }
      >
        {isAsm ? <AsmSidebar /> : <AppSidebar />}
        <div className="flex min-w-0 flex-1 flex-col">
          {isAsm ? <AsmTopBar /> : <TopBar />}
          <main className="mx-auto w-full min-w-0 max-w-[1600px] flex-1 px-3 py-3.5 sm:px-4 sm:py-4 md:px-6 md:py-5">
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <Outlet />
          </main>
          <footer className="border-t px-4 py-2.5 text-xs text-muted-foreground md:px-6">
            SCOOP CLUB · Kwality Wall's employee rewards · All figures are illustrative demo data.
          </footer>
        </div>
      </div>
    </SidebarProvider>
  );
}
