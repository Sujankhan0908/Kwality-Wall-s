import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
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

const { mockDownloadCsv } = vi.hoisted(() => ({
  mockDownloadCsv: vi.fn(),
}));

vi.mock("@/lib/export", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/export")>();
  return {
    ...actual,
    downloadCsv: mockDownloadCsv,
  };
});

vi.mock("@tanstack/react-router", async () => {
  const actual =
    await vi.importActual<typeof import("@tanstack/react-router")>("@tanstack/react-router");
  return {
    ...actual,
    Link: ({
      to,
      params,
      children,
      ...rest
    }: {
      to: string;
      params?: Record<string, string>;
      children: ReactNode;
    }) => {
      let href = to;
      if (params) {
        for (const [k, v] of Object.entries(params)) {
          href = href.replace(`$${k}`, v);
        }
      }
      return (
        <a href={href} {...rest}>
          {children}
        </a>
      );
    },
  };
});

import { REPORT_DEFINITIONS, ReportDetailPage, ReportsPage } from "@/ho/pages/reports-page";
import { StoreProvider } from "@/lib/store";

describe("HO Reports Hub & Report Detail Pages", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockDownloadCsv.mockClear();
  });

  afterEach(() => {
    cleanup();
  });

  it("renders all 7 report cards on /reports and each card links to /reports/<slug>", () => {
    render(
      <StoreProvider>
        <ReportsPage />
      </StoreProvider>,
    );

    expect(screen.getByText("Reports")).toBeTruthy();
    expect(screen.getByText("Pick a report to view and export programme data.")).toBeTruthy();
    expect(screen.queryByText(/Expired Scoops/i)).toBeNull();

    const links = screen.getAllByRole("link");
    expect(links).toHaveLength(REPORT_DEFINITIONS.length);

    for (const def of REPORT_DEFINITIONS) {
      const link = links.find((a) => a.getAttribute("href") === `/reports/${def.slug}`);
      expect(link).toBeDefined();
      expect(link?.textContent).toContain(def.title);
    }
  });

  it.each(REPORT_DEFINITIONS.map((d) => [d.slug, d.title] as const))(
    "renders %s report with back link and working Export CSV",
    (slug, title) => {
      render(
        <StoreProvider>
          <ReportDetailPage slug={slug} />
        </StoreProvider>,
      );

      expect(screen.getByRole("heading", { name: title })).toBeTruthy();
      const backLink = screen.getByRole("link", { name: "Reports" });
      expect(backLink.getAttribute("href")).toBe("/reports");

      const exportBtn = screen.getByRole("button", { name: /Export CSV/i });
      fireEvent.click(exportBtn);

      expect(mockDownloadCsv).toHaveBeenCalledTimes(1);
      const [filename, headers, rows] = mockDownloadCsv.mock.calls[0]!;
      expect(typeof filename).toBe("string");
      expect(Array.isArray(headers)).toBe(true);
      expect(headers.length).toBeGreaterThan(0);
      expect(Array.isArray(rows)).toBe(true);
      expect(rows.length).toBeGreaterThan(0);

      if (slug === "redemption-status") {
        const manageLink = screen.getByRole("link", { name: /Manage redemptions/i });
        expect(manageLink.getAttribute("href")).toBe("/redemptions");
        expect(rows).toHaveLength(6); // 6 regions
        const totalVouchers = rows.reduce((s: number, r: unknown[]) => s + Number(r[1] ?? 0), 0);
        expect(totalVouchers).toBeGreaterThan(0);
      }
    },
  );
});
