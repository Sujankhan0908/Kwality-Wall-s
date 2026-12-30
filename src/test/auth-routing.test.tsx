import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const memoryStorage = (() => {
  let store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store = new Map();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  } satisfies Storage;
})();

if (typeof window.localStorage?.getItem !== "function") {
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: memoryStorage,
  });
}

const { mockNavigate, mockToastError } = vi.hoisted(() => ({
  mockNavigate: vi.fn(),
  mockToastError: vi.fn(),
}));

vi.mock("@tanstack/react-router", async () => {
  const actual =
    await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock("sonner", async () => {
  const actual = await vi.importActual<typeof import("sonner")>("sonner");
  return {
    ...actual,
    toast: {
      ...actual.toast,
      error: mockToastError,
    },
  };
});

import { AsmTopBar } from "@/asm/layouts/asm-top-bar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AUTH_STORAGE_KEY, AuthProvider, getStoredSession, useAuth } from "@/lib/auth-context";
import { enforceRouteAccess } from "@/lib/route-guard";
import { StoreProvider } from "@/lib/store";
import { LoginPage } from "@/shared/pages/login-page";

function expectRedirect(fn: () => void): { to: string; search?: Record<string, unknown> } {
  try {
    fn();
  } catch (thrown: unknown) {
    if (thrown && typeof thrown === "object" && "options" in thrown) {
      return (thrown as { options: { to: string; search?: Record<string, unknown> } }).options;
    }
    throw thrown;
  }
  throw new Error("Expected redirect to be thrown");
}

function AuthStateProbe() {
  const { currentUser, signOut } = useAuth();
  return (
    <div>
      <span data-testid="auth-role">{currentUser?.role ?? "none"}</span>
      <span data-testid="auth-name">{currentUser?.name ?? "none"}</span>
      <span data-testid="auth-region">{currentUser?.region ?? "none"}</span>
      <button type="button" onClick={signOut}>
        Sign out probe
      </button>
    </div>
  );
}

describe("Mock authentication and role-based route guards", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockNavigate.mockReset();
    mockToastError.mockReset();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    cleanup();
  });

  it("1. redirects signed-out user opening a protected route to /login with redirect query", () => {
    const redirected = expectRedirect(() => enforceRouteAccess("/reports", "/reports?tab=1", null));
    expect(redirected.to).toBe("/login");
    expect(redirected.search).toEqual({ redirect: "/reports?tab=1" });
  });

  it("2 & 3. redirects ASM opening an HO route to /asm and shows access-denied toast", () => {
    const asmUser = { role: "ASM" as const, name: "Rohan Mehta", region: "West" };
    const redirected = expectRedirect(() => enforceRouteAccess("/settings", "/settings", asmUser));
    expect(redirected.to).toBe("/asm");
    expect(mockToastError).toHaveBeenCalledWith("You don't have access to that page");
  });

  it("4. shows 'Wrong username or password' for invalid credentials", async () => {
    render(
      <StoreProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </StoreProvider>,
    );

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "HO" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "wrongpass" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong username or password");
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("5. signs in HO with valid credentials and redirects to /", async () => {
    render(
      <StoreProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </StoreProvider>,
    );

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "HO" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/" });
    });
    expect(getStoredSession()).toEqual({
      role: "HO",
      name: "HO Sales Excellence",
      region: "National",
    });
  });

  it("6. signs in ASM with valid credentials using first seeded ASM and redirects to /asm", async () => {
    render(
      <StoreProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </StoreProvider>,
    );

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "ASM" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/asm" });
    });
    const session = getStoredSession();
    expect(session?.role).toBe("ASM");
    expect(session?.name).toBeTruthy();
    expect(session?.region).toBeTruthy();
  });

  it("7. restores persisted session from localStorage across page refresh (remount)", () => {
    window.localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ role: "HO", name: "HO Sales Excellence", region: "National" }),
    );

    render(
      <StoreProvider>
        <AuthProvider>
          <AuthStateProbe />
        </AuthProvider>
      </StoreProvider>,
    );

    expect(screen.getByTestId("auth-role")).toHaveTextContent("HO");
    expect(screen.getByTestId("auth-name")).toHaveTextContent("HO Sales Excellence");
    expect(screen.getByTestId("auth-region")).toHaveTextContent("National");
  });

  it("8. sign out clears localStorage session and protected routes redirect to /login", () => {
    window.localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ role: "HO", name: "HO Sales Excellence", region: "National" }),
    );

    render(
      <StoreProvider>
        <AuthProvider>
          <AuthStateProbe />
        </AuthProvider>
      </StoreProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /sign out probe/i }));
    expect(screen.getByTestId("auth-role")).toHaveTextContent("none");
    expect(window.localStorage.getItem(AUTH_STORAGE_KEY)).toBeNull();

    const redirected = expectRedirect(() => enforceRouteAccess("/", "/"));
    expect(redirected.to).toBe("/login");
  });

  it("9. opening /login while signed in redirects to the role's home page", () => {
    const hoRedirect = expectRedirect(() =>
      enforceRouteAccess("/login", "/login", {
        role: "HO",
        name: "HO Sales Excellence",
        region: "National",
      }),
    );
    expect(hoRedirect.to).toBe("/");

    const asmRedirect = expectRedirect(() =>
      enforceRouteAccess("/login", "/login", {
        role: "ASM",
        name: "Rohan Mehta",
        region: "West",
      }),
    );
    expect(asmRedirect.to).toBe("/asm");
  });

  it("10. hides Demo ASM switcher when VITE_DEMO_MODE=false", async () => {
    vi.stubEnv("VITE_DEMO_MODE", "false");
    window.localStorage.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ role: "ASM", name: "Rohan Mehta", region: "West" }),
    );

    render(
      <StoreProvider>
        <AuthProvider>
          <SidebarProvider>
            <AsmTopBar />
          </SidebarProvider>
        </AuthProvider>
      </StoreProvider>,
    );

    const accountBtn = screen.getByRole("button", { name: /asm account menu/i });
    fireEvent.pointerDown(accountBtn);
    fireEvent.click(accountBtn);

    await waitFor(() => {
      expect(screen.getByText(/sign out/i)).toBeInTheDocument();
    });
    expect(screen.queryByText(/switch active asm/i)).not.toBeInTheDocument();
  });

  it("11. shows field-level errors when username and password are empty without banner and focuses username", () => {
    render(
      <StoreProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </StoreProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByText("Enter your username")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Username")).toHaveFocus();
  });

  it("12. focuses password when only password is empty and clears field error on typing", () => {
    render(
      <StoreProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </StoreProvider>,
    );

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "ho" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.queryByText("Enter your username")).not.toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveFocus();

    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "1" } });
    expect(screen.queryByText("Enter your password")).not.toBeInTheDocument();
  });

  it("13. trims spaces and accepts case-insensitive username on login", async () => {
    render(
      <StoreProvider>
        <AuthProvider>
          <LoginPage />
        </AuthProvider>
      </StoreProvider>,
    );

    fireEvent.change(screen.getByLabelText("Username"), { target: { value: "  Asm  " } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/asm" });
    });
  });
});
