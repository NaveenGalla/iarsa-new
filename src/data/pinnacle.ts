/**
 * Verified Asian / World Skate results for IARSA skaters.
 * Add an entry ONLY after checking the certificate or official result sheet.
 * Skater names are published only with the family's consent.
 * The Pinnacle section shows these entries as soon as the list is non-empty.
 */
export type PinnacleResult = {
  championship: string; // e.g. "20th Asian Roller Skating Championship"
  tier: "Asian" | "World";
  year: number;
  place: string; // e.g. "Seoul, South Korea"
  event: string; // e.g. "Solo Dance, Cadet"
  medal: "Gold" | "Silver" | "Bronze";
  skater?: string;
};

export const PINNACLE_RESULTS: PinnacleResult[] = [];
