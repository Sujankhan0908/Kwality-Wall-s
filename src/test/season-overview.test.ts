import { describe, expect, it } from "vitest";

import { buildPeriodOptionsFromSeasons, computePeriodOverview } from "@/lib/metrics";
import {
  initialLedger,
  initialRegions,
  initialSeasons,
  initialUsers,
  type SeasonConfig,
} from "@/lib/mock-data";

describe("Centralised Season Configuration & Overview Period Filtering", () => {
  it("1. builds Season 1 dropdown options with only January–April 2027", () => {
    const options = buildPeriodOptionsFromSeasons(initialSeasons);
    const labels = options.map((o) => o.label);

    expect(labels).toEqual([
      "Season 1",
      "January 2027",
      "February 2027",
      "March 2027",
      "April 2027",
    ]);
    expect(labels.some((l) => l.includes("December"))).toBe(false);
  });

  it("2. aggregates Season 1 across Jan–Apr 2027 and filters individual months without double counting", () => {
    const seasonRes = computePeriodOverview({
      regions: initialRegions,
      users: initialUsers,
      ledger: initialLedger,
      seasons: initialSeasons,
      periodValue: "season:SEA-01",
    });

    const janRes = computePeriodOverview({
      regions: initialRegions,
      users: initialUsers,
      ledger: initialLedger,
      seasons: initialSeasons,
      periodValue: "2027-01",
    });

    const febRes = computePeriodOverview({
      regions: initialRegions,
      users: initialUsers,
      ledger: initialLedger,
      seasons: initialSeasons,
      periodValue: "2027-02",
    });

    const marRes = computePeriodOverview({
      regions: initialRegions,
      users: initialUsers,
      ledger: initialLedger,
      seasons: initialSeasons,
      periodValue: "2027-03",
    });

    const aprRes = computePeriodOverview({
      regions: initialRegions,
      users: initialUsers,
      ledger: initialLedger,
      seasons: initialSeasons,
      periodValue: "2027-04",
    });

    expect(janRes.stat.placements).toBeGreaterThan(0);
    expect(febRes.stat.placements).toBeGreaterThan(0);
    expect(marRes.stat.placements).toBeGreaterThan(0);
    expect(aprRes.stat.placements).toBeGreaterThan(0);

    // Season 1 total equals sum of its configured months
    expect(seasonRes.stat.placements).toBe(
      janRes.stat.placements +
        febRes.stat.placements +
        marRes.stat.placements +
        aprRes.stat.placements,
    );
    expect(seasonRes.stat.target).toBe(
      janRes.stat.target + febRes.stat.target + marRes.stat.target + aprRes.stat.target,
    );
    expect(seasonRes.stat.scoopsIssued).toBe(
      janRes.stat.scoopsIssued +
        febRes.stat.scoopsIssued +
        marRes.stat.scoopsIssued +
        aprRes.stat.scoopsIssued,
    );
  });

  it("3. automatically updates dropdown options and calculations when a second season is added", () => {
    const season2: SeasonConfig = {
      id: "SEA-02",
      name: "Season 2 (May–Aug 2027)",
      months: ["2027-05", "2027-06", "2027-07", "2027-08"],
      status: "Upcoming",
      createdAt: "2027-01-01",
    };

    const twoSeasons = [...initialSeasons, season2];
    const options = buildPeriodOptionsFromSeasons(twoSeasons);

    expect(options.map((o) => o.label)).toContain("Season 2 (May–Aug 2027)");
    expect(options.map((o) => o.label)).toContain("May 2027");
    expect(options.map((o) => o.label)).toContain("August 2027");

    const s2Overview = computePeriodOverview({
      regions: initialRegions,
      users: initialUsers,
      ledger: initialLedger,
      seasons: twoSeasons,
      periodValue: "season:SEA-02",
    });

    expect(s2Overview.activeSeason?.id).toBe("SEA-02");
    expect(s2Overview.placementTrend).toHaveLength(4);
    expect(s2Overview.stat.placements).toBe(0);
  });
});
