import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { SettingsPage } from "@/ho/pages/settings-page";
import { computeSeasonStatus } from "@/lib/metrics";
import { StoreProvider } from "@/lib/store";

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

function renderSettings() {
  return render(
    <StoreProvider>
      <TooltipProvider>
        <SettingsPage />
      </TooltipProvider>
    </StoreProvider>,
  );
}

describe("Settings > Season setup", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("calculates Active, Upcoming, and Completed status from current date", () => {
    const refDate = new Date("2027-02-15T10:00:00");
    expect(computeSeasonStatus(["2027-01", "2027-02", "2027-03"], refDate)).toBe("Active");
    expect(computeSeasonStatus(["2027-05", "2027-06"], refDate)).toBe("Upcoming");
    expect(computeSeasonStatus(["2026-10", "2026-11"], refDate)).toBe("Completed");
  });

  it("disables Delete for a season with data and blocks overlapping months", () => {
    renderSettings();

    const deleteSeason1Btn = screen.getByRole("button", { name: "Delete Season 1" });
    expect(deleteSeason1Btn).toBeDisabled();
    expect(deleteSeason1Btn.parentElement).toHaveAttribute(
      "title",
      "This season has data and can't be deleted.",
    );

    fireEvent.click(screen.getByRole("button", { name: /create season/i }));

    const janCheckbox = screen.getByRole("checkbox", { name: /Jan 2027/i });
    expect(janCheckbox).toBeDisabled();
    expect(screen.getAllByText("Used in Season 1").length).toBe(4);
  });

  it("allows creating and deleting an empty season after confirmation", () => {
    renderSettings();

    fireEvent.click(screen.getByRole("button", { name: /create season/i }));

    fireEvent.change(screen.getByLabelText("Season Name"), {
      target: { value: "Season 2" },
    });
    fireEvent.click(screen.getByRole("checkbox", { name: /May 2027/i }));
    fireEvent.click(screen.getByRole("checkbox", { name: /Jun 2027/i }));

    const createButtons = screen.getAllByRole("button", { name: "Create Season" });
    fireEvent.click(createButtons[createButtons.length - 1]!);

    expect(screen.getByText("Season 2")).toBeInTheDocument();

    const deleteSeason2Btn = screen.getByRole("button", { name: "Delete Season 2" });
    expect(deleteSeason2Btn).toBeEnabled();
    fireEvent.click(deleteSeason2Btn);

    expect(screen.getByText("Delete Season 2? This can't be undone.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    expect(screen.queryByText("Season 2")).not.toBeInTheDocument();
  });
});
