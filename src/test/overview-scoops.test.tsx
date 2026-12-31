import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { OverviewPage } from "@/ho/pages/overview-page";
import { formatCompact, formatINR } from "@/lib/format";
import { computePeriodOverview, computeRegionsFromUsers } from "@/lib/metrics";
import { initialLedger, initialRegions, initialSeasons, initialUsers } from "@/lib/mock-data";
import { StoreProvider } from "@/lib/store";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to }: { children: ReactNode; to: string }) => <a href={to}>{children}</a>,
}));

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

if (typeof globalThis.ResizeObserver === "undefined") {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

if (typeof window.localStorage?.getItem !== "function") {
  Object.defineProperty(window, "localStorage", {
    configurable: true,
    value: memoryStorage,
  });
}

describe("HO Overview Scoops consistency", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("Overview Scoops Issued equals the ledger total for Season 1", () => {
    const ledgerIssued = initialLedger
      .filter((e) => e.status === "Completed" && e.scoops > 0)
      .reduce((s, e) => s + e.scoops, 0);
    const ledgerDebits = Math.abs(
      initialLedger
        .filter((e) => e.status === "Completed" && e.scoops < 0)
        .reduce((s, e) => s + e.scoops, 0),
    );

    const regions = computeRegionsFromUsers(initialRegions, initialUsers, initialLedger);
    const overview = computePeriodOverview({
      regions,
      users: initialUsers,
      ledger: initialLedger,
      seasons: initialSeasons,
    });

    expect(overview.stat.scoopsIssued).toBe(ledgerIssued);
    expect(overview.stat.scoopsRedeemed).toBe(ledgerDebits);

    render(
      <StoreProvider>
        <OverviewPage search={{}} onSearchChange={() => {}} />
      </StoreProvider>,
    );

    expect(screen.getByText(formatCompact(ledgerIssued))).toBeInTheDocument();
    expect(screen.getByText(formatINR(ledgerIssued - ledgerDebits))).toBeInTheDocument();
    expect(
      screen.getByText(
        `Placements ${formatCompact(22076)} · Stones ${formatCompact(29700)} · Games ${formatCompact(12050)}`,
      ),
    ).toBeInTheDocument();
  });
});
