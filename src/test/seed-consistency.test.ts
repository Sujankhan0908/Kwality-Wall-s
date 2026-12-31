import { describe, expect, it } from "vitest";

import { computePeriodOverview, computeRegionsFromUsers } from "@/lib/metrics";
import {
  expectedScoopsPer100,
  initialGames,
  initialLedger,
  initialPhysicalGifts,
  initialRegions,
  initialRewards,
  initialScoopAdjustments,
  initialSeasons,
  initialUsers,
  initialVoucherCodes,
  initialVoucherRedemptions,
} from "@/lib/mock-data";

describe("Seed data consistency across pages", () => {
  it("Scoops issued equals sum of ledger credits, and outstanding = issued - redeemed - TDS", () => {
    const placementScoops = initialLedger
      .filter((e) => e.status === "Completed" && e.type === "Placement credit")
      .reduce((s, e) => s + e.scoops, 0);
    const stoneScoops = initialLedger
      .filter((e) => e.status === "Completed" && e.type === "Scoop Stone")
      .reduce((s, e) => s + e.scoops, 0);
    const gameScoops = initialLedger
      .filter((e) => e.status === "Completed" && e.type === "Game")
      .reduce((s, e) => s + e.scoops, 0);
    const manualRows = initialLedger.filter((e) => e.type === "Manual adjustment");

    const issued = placementScoops + stoneScoops + gameScoops;
    const allCredits = initialLedger
      .filter((e) => e.status === "Completed" && e.scoops > 0)
      .reduce((s, e) => s + e.scoops, 0);
    expect(issued).toBe(allCredits);
    expect(manualRows).toHaveLength(0);
    expect(initialScoopAdjustments).toHaveLength(0);

    const redeemed = Math.abs(
      initialLedger
        .filter((e) => e.status === "Completed" && e.type === "Redemption")
        .reduce((s, e) => s + e.scoops, 0),
    );
    const tds = Math.abs(
      initialLedger
        .filter((e) => e.status === "Completed" && e.type === "TDS")
        .reduce((s, e) => s + e.scoops, 0),
    );
    const outstanding = initialUsers.reduce((s, u) => s + u.scoops, 0);

    expect(outstanding).toBe(issued - redeemed - tds);
    for (const u of initialUsers) {
      expect(u.scoops).toBeGreaterThanOrEqual(0);
    }

    const regions = computeRegionsFromUsers(initialRegions, initialUsers, initialLedger);
    const overview = computePeriodOverview({
      regions,
      users: initialUsers,
      ledger: initialLedger,
      seasons: initialSeasons,
    });

    console.info("SEED_TOTALS", {
      placements: overview.stat.placements,
      target: overview.stat.target,
      issued,
      placementScoops,
      stoneScoops,
      gameScoops,
      redeemed,
      tds,
      outstanding,
    });
  });

  it("aligns game days, redemptions, voucher codes, and reward redeemed counts inside Season 1", () => {
    for (const e of initialLedger) {
      expect(e.date >= "2027-01-01" && e.date <= "2027-04-30").toBe(true);
    }

    const completedGameTotal = initialGames
      .filter((g) => g.status === "Completed")
      .reduce((s, g) => {
        expect(g.scoopsGiven).toBe(Math.round((g.plays * expectedScoopsPer100(g.outcomes)) / 100));
        return s + g.scoopsGiven;
      }, 0);
    const ledgerGameTotal = initialLedger
      .filter((e) => e.type === "Game")
      .reduce((s, e) => s + e.scoops, 0);
    expect(ledgerGameTotal).toBe(completedGameTotal);

    const totalRedeemedCount = initialRewards.reduce((s, r) => s + r.redeemed, 0);
    expect(totalRedeemedCount).toBe(initialVoucherRedemptions.length + initialPhysicalGifts.length);

    const usedCodes = initialVoucherCodes.filter((vc) => vc.status === "Used");
    expect(usedCodes).toHaveLength(initialVoucherRedemptions.length);
  });
});
