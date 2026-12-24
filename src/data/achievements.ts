import type { StaticImageData } from "next/image";
import overviewRaw from "./achievements-overview.json";
import nationalsRaw from "./nationals-2026.json";
import resultsPosterImg from "../../public/achievements/nationals-2026-results.jpg";
import winnersPosterImg from "../../public/achievements/nationals-2026-medal-winners.jpg";

export type MedalKind = "Gold" | "Silver" | "Bronze";

export interface LevelMedalRow {
  level: string;
  gold: number;
  silver: number;
  bronze: number;
  medals: number;
  participated: number;
  entries: number;
}

export interface YearMedalRow {
  year: number;
  gold: number;
  silver: number;
  bronze: number;
  medals: number;
  participated: number;
  entries: number;
}

export interface SkaterResultRow {
  list_no: number;
  name: string;
  gender: string;
  medal: MedalKind;
}

export interface MedalUnit {
  medal: MedalKind;
  members: { name: string; gender: string }[];
}

export interface DisciplineAgeGroup {
  age_group: string | null;
  results: SkaterResultRow[];
  medal_units?: MedalUnit[];
  medal_counting?: string;
}

export interface DisciplineResult {
  discipline: string;
  type: "individual" | "pair" | "team";
  medals: {
    gold: number;
    silver: number;
    bronze: number;
    total: number;
  };
  skater_medal_entries: number;
  age_groups: DisciplineAgeGroup[];
}

export interface AchievementsOverviewData {
  academy: string;
  lifetime_totals: {
    gold: number;
    silver: number;
    bronze: number;
    medals: number;
    basis: string;
    career_portal_medals: number;
    nationals_2026_medals: number;
  };
  skater_counts: {
    combined_skaters_with_at_least_one_medal: number;
    nationals_2026_medal_winning_skaters: number;
  };
  by_level: {
    lifetime: LevelMedalRow[];
  };
  by_year: {
    lifetime: YearMedalRow[];
  };
}

export interface Nationals2026Data {
  academy: {
    name: string;
    short_name: string;
    city: string;
  };
  event: {
    name: string;
    venue_city: string;
    venue_state: string;
    dates_display: string;
    federation: string;
    host: string;
  };
  headline: {
    result: string;
    skaters_participated: number;
    skaters_won_medals: number;
    skaters_won_medals_display: string;
    total_medals: number;
    gold: number;
    silver: number;
    bronze: number;
    counting_rule: string;
    per_skater_medal_entries: {
      total: number;
      gold: number;
      silver: number;
      bronze: number;
    };
  };
  badges: { text: string }[];
  credits: { name: string; roles: string[] }[];
  disciplines: DisciplineResult[];
}

const rawOverview = overviewRaw as unknown as AchievementsOverviewData;
const rawNationals = nationalsRaw as unknown as Nationals2026Data;

export const ACHIEVEMENTS_OVERVIEW: AchievementsOverviewData = {
  ...rawOverview,
  academy: "Indian Amateur Roller Skating Academy (IARSA), Visakhapatnam",
};

export const NATIONALS_2026: Nationals2026Data = {
  ...rawNationals,
  academy: {
    ...rawNationals.academy,
    name: "Indian Amateur Roller Skating Academy",
  },
};

function sumRows(rows: LevelMedalRow[]) {
  return rows.reduce(
    (acc, r) => ({
      gold: acc.gold + r.gold,
      silver: acc.silver + r.silver,
      bronze: acc.bronze + r.bronze,
      medals: acc.medals + r.medals,
    }),
    { gold: 0, silver: 0, bronze: 0, medals: 0 },
  );
}

export const INTERNATIONAL_COMBINED = sumRows(
  ACHIEVEMENTS_OVERVIEW.by_level.lifetime.filter(
    (r) => r.level === "International" || r.level === "Open International",
  ),
);

export const NATIONAL_COMBINED = sumRows(
  ACHIEVEMENTS_OVERVIEW.by_level.lifetime.filter(
    (r) => r.level === "National" || r.level === "Open National",
  ),
);

export interface NationalsPoster {
  id: string;
  title: string;
  caption: string;
  image: StaticImageData;
  alt: string;
}

export const NATIONALS_POSTERS: NationalsPoster[] = [
  {
    id: "results-summary",
    title: "Official Results Summary Poster",
    caption:
      "64th National Roller Skating Championships 2026 — 100% Result (34/34 skaters, 45 medals) & 4 Andhra Pradesh records.",
    image: resultsPosterImg,
    alt: "IARSA 64th National Roller Skating Championships 2026 official results poster showing 17 Gold, 18 Silver, 10 Bronze, 45 total medals, Simhadri, and Seelam Lakshman",
  },
  {
    id: "medal-winners",
    title: "Medal Winners Roster Poster",
    caption:
      "Complete IARSA Visakhapatnam skater-by-skater medal winners across all eight artistic & inline disciplines.",
    image: winnersPosterImg,
    alt: "IARSA Medal Winners poster for the 64th National Roller Skating Championship 2026 listing all 34 medal-winning skaters",
  },
];
