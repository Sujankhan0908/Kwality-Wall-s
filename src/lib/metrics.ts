import type { Period, PeriodStat, Region } from "./mock-data";

export function sumStats(regions: Region[], period: Period): PeriodStat {
  return regions.reduce<PeriodStat>(
    (total, region) => {
      const stat = region[period];
      return {
        target: total.target + stat.target,
        placements: total.placements + stat.placements,
        billed8k: total.billed8k + stat.billed8k,
        unbilled: total.unbilled + stat.unbilled,
        scoopsIssued: total.scoopsIssued + stat.scoopsIssued,
        scoopsRedeemed: total.scoopsRedeemed + stat.scoopsRedeemed,
      };
    },
    { target: 0, placements: 0, billed8k: 0, unbilled: 0, scoopsIssued: 0, scoopsRedeemed: 0 },
  );
}

export function billedAny(stat: PeriodStat): number {
  return stat.placements - stat.unbilled;
}
