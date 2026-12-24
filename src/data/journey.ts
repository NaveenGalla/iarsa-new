import { ACHIEVEMENTS_OVERVIEW, NATIONALS_2026 } from "@/data/achievements";
import type { RoadStep } from "@/components/JourneyRoad";

/* The five stops on the road from a first class to the Indian team, shared
   by the home page section and the full /journey page. */

export const lvl = (name: string) =>
  ACHIEVEMENTS_OVERVIEW.by_level.lifetime.find((r) => r.level === name)!;

export function journeyData() {
  const intl = ["International", "Open International"].map((n) => lvl(n));
  const intlTotal = intl.reduce(
    (a, r) => ({
      gold: a.gold + r.gold,
      silver: a.silver + r.silver,
      bronze: a.bronze + r.bronze,
      medals: a.medals + r.medals,
    }),
    { gold: 0, silver: 0, bronze: 0, medals: 0 },
  );
  const nat = NATIONALS_2026.headline;
  const sum = (a: string, b: string) => lvl(a).medals + lvl(b).medals;

  const steps: RoadStep[] = [
    {
      title: "Hobby",
      headline: "It starts as a hobby.",
      body: "Most kids come to Shivaji Park just for fun. Along the way they pick up the art: balance, edges, stops, and how to fall without getting hurt.",
      stat: "5 days",
      statLabel: "a week, mornings or evenings",
      grow: "Courage",
      growNote: "Falling stops being scary.",
    },
    {
      title: "Performance",
      headline: "Then they learn to perform.",
      body: "Steps, spins and spirals get set to music and turned into a routine, skated in front of people who are watching.",
      stat: "1st",
      statLabel: "routine set to music",
      grow: "Expression",
      growNote: "They learn to own the rink while people watch.",
    },
    {
      title: "District & State",
      headline: "The first medals.",
      body: "Judges mark technique and artistry, and there is one attempt to get it right. Do well at state level and the road leads on to Nationals.",
      stat: String(sum("District", "State")),
      statLabel: "medals at district and state level",
      grow: "Composure",
      growNote: "Nerves show up. They skate anyway.",
    },
    {
      title: "Nationals",
      headline: `${nat.skaters_participated} skaters went. All ${nat.skaters_won_medals} won.`,
      body: `Clear state and it is Nationals. At the 64th, in December 2026, every IARSA skater who competed won a medal: ${nat.total_medals} in all, ${nat.gold} gold.`,
      stat: String(sum("National", "Open National")),
      statLabel: "national and open national medals",
      grow: "Discipline",
      growNote: "Training on the days they would rather sleep in.",
    },
    {
      title: "Team India",
      headline: "From 13, a shot at India.",
      body: "Once they turn 13, the strongest national skaters can be picked to represent India at international events. Few get here, and every one of them started as a hobby.",
      stat: String(intlTotal.medals),
      statLabel: "international and open international medals",
      grow: "Pride",
      growNote: "Skating in India's colours.",
    },
  ];

  return { steps, intlTotal, nat };
}

export const JOURNEY_LEAD =
  "Most kids start skating as a hobby. Some pick up the art, learn to perform, win at district and state level and go on to Nationals. From 13, a few get the chance to skate for India.";
