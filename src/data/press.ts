export type PressCategory = "press" | "official" | "media";
export type PressScope = "local" | "state" | "national" | "international";

export interface PressItem {
  id: string;
  year: number | null;
  yearLabel: string;
  title: string;
  summary: string;
  publication: string;
  sourceLabel: string;
  url?: string;
  archivedNote?: string;
  category: PressCategory;
  scope: PressScope;
  featured?: boolean;
  coaches?: string[];
}

export const SCOPE_LABELS: Record<PressScope, string> = {
  local: "Local",
  state: "State",
  national: "National",
  international: "International",
};

export const PUBLICATIONS = [
  "The Hindu",
  "The Times of India",
  "The New Indian Express",
  "The Hans India",
  "Deccan Chronicle",
  "United News of India",
  "Yo! Vizag",
  "The Coastal Times",
  "RSFI",
] as const;

export const COACH_PRESS_SPOTLIGHT_IDS = [
  "jessy-nationals-2026",
  "thehindu-harikamal-asian-2025",
  "dc-jessy-bal-puraskar-2024",
] as const;

export const PRESS_ITEMS: PressItem[] = [
  // Press coverage (20)
  {
    id: "jessy-nationals-2026",
    year: 2026,
    yearLabel: "2026",
    title: "Three national silver medals for Jessy Raj at the 64th Nationals",
    summary:
      "Simhadri’s student Jessy Raj Mathrapu took silver in inline free skating, solo dance and couple dance at the 64th National Roller Skating Championship in Bengaluru.",
    publication: "The Hans India",
    sourceLabel: "The Hans India",
    url: "https://www.thehansindia.com/andhra-pradesh/skater-jessys-triple-silver-triumph-brings-laurels-to-ap-1153336",
    category: "press",
    scope: "national",
    featured: true,
    coaches: ["Simhadri"],
  },
  {
    id: "mykhel-jessy-khelo-india-2026",
    year: 2026,
    yearLabel: "2026",
    title: "Khelo India Winter Games silver and roller-to-ice shift",
    summary:
      "Jessy Raj Mathrapu reflects on transitioning from artistic roller skating to win figure skating silver at the Khelo India Winter Games 2026 in Ladakh.",
    publication: "myKhel",
    sourceLabel: "myKhel",
    url: "https://www.mykhel.com/more-sports/kiwg-2026-andhra-girl-jessy-raj-mathrapu-reflects-on-khelo-india-silver-roller-to-ice-shift-408603.html",
    category: "press",
    scope: "national",
    coaches: ["Simhadri"],
  },
  {
    id: "lakshman-63rd-nationals-2025",
    year: 2025,
    yearLabel: "2025",
    title: "National championship organising committee in Visakhapatnam",
    summary:
      "Seelam Lakshman served on the organising committee for the 63rd National Roller Skating Championship in Visakhapatnam, welcoming 4,000 skaters.",
    publication: "The Hans India",
    sourceLabel: "The Hans India",
    url: "https://www.thehansindia.com/andhra-pradesh/63rd-natl-roller-skating-ampionship-to-witness-4000-skaters-in-action-1028965",
    category: "press",
    scope: "national",
    coaches: ["Seelam Lakshman"],
  },
  {
    id: "coastaltimes-63rd-nationals-2025",
    year: 2025,
    yearLabel: "2025",
    title: "63rd National Roller-Skating Championship begins in Visakhapatnam",
    summary:
      "Local coverage of the 63rd Nationals hosted across Shivaji Park, VMRDA Park and Boyapalem, featuring artistic skating events and organising notes involving Lakshman.",
    publication: "The Coastal Times",
    sourceLabel: "The Coastal Times",
    url: "https://thecoastaltimes.in/63rd-national-roller-skating-championship-begins-in-visakhapatnam/",
    category: "press",
    scope: "local",
    coaches: ["Seelam Lakshman"],
  },
  {
    id: "thehindu-harikamal-asian-2025",
    year: 2025,
    yearLabel: "2025",
    title: "Vizag youth Hari Kamal Naidu excels at Asian roller skating tourney",
    summary:
      "Visakhapatnam artistic skater Pilla Hari Kamal Naidu won gold in show group, silver in quartet, and bronze in solo and couple dance at the Asian Roller Skating Championships in South Korea.",
    publication: "The Hindu",
    sourceLabel: "The Hindu",
    url: "https://www.thehindu.com/news/cities/Visakhapatnam/vizag-youth-excels-at-asian-roller-skating-tourney/article69884357.ece",
    category: "press",
    scope: "international",
    featured: true,
    coaches: ["Simhadri"],
  },
  {
    id: "thehindu-jessy-asian-2025",
    year: 2025,
    yearLabel: "2025",
    title: "A.P. skater Jessy Raj shines at the 20th Asian Championship",
    summary:
      "The Hindu covered Jessy Raj Mathrapu’s sub-junior solo dance silver medal for India at the 20th Asian Roller Skating Championship in South Korea.",
    publication: "The Hindu",
    sourceLabel: "The Hindu",
    url: "https://www.thehindu.com/news/national/andhra-pradesh/ap-skater-jessy-raj-shines-at-asian-championship/article69865654.ece",
    category: "press",
    scope: "international",
    coaches: ["Simhadri"],
  },
  {
    id: "yovizag-rushil-asian-2025",
    year: 2025,
    yearLabel: "2025",
    title: "Vizag skaters win big at the 20th Asian Roller Skating Championships",
    summary:
      "Visakhapatnam’s Rushil Bendi clinched gold in Cadet 11–14 artistic solo dance at the 20th Asian Roller Skating Championships in South Korea.",
    publication: "Yo! Vizag",
    sourceLabel: "Yo! Vizag",
    url: "https://www.yovizag.com/kids-from-visakhapatnam-win-big-at-20th-asian-roller-skating-championships/",
    category: "press",
    scope: "local",
    coaches: ["Simhadri"],
  },
  {
    id: "nie-jessy-taiwan-2025",
    year: 2025,
    yearLabel: "2025",
    title: "Andhra Pradesh skaters shine at Taiwan Championship",
    summary:
      "Regional coverage of Jessy Raj Mathrapu’s international performance representing India at the Taiwan artistic roller skating championship.",
    publication: "The New Indian Express",
    sourceLabel: "The New Indian Express",
    url: "https://www.newindianexpress.com/cities/vijayawada/2025/Apr/01/vijayawada-skaters-shine-at-taiwan-championship",
    category: "press",
    scope: "state",
    coaches: ["Simhadri"],
  },
  {
    id: "dc-jessy-bal-puraskar-2024",
    year: 2024,
    yearLabel: "2024",
    title: "President Murmu presents PM Rashtriya Bal Puraskar to Jessy Raj",
    summary:
      "National honour recognising Jessy Raj Mathrapu’s achievements in artistic roller skating, presented by the President of India in New Delhi.",
    publication: "Deccan Chronicle",
    sourceLabel: "Deccan Chronicle",
    url: "https://www.deccanchronicle.com/southern-states/andhra-pradesh/president-murmu-presents-pm-rashtriya-bala-puraskar-to-ap-skater-jessy-raj-1849918",
    category: "press",
    scope: "national",
    featured: true,
    coaches: ["Simhadri"],
  },
  {
    id: "simhadri-team-india-profile-2024",
    year: 2024,
    yearLabel: "2024",
    title: "Team India artistic coach featured in national athlete profile",
    summary:
      "The New Indian Express identified Simhachalam Ch. (Simhadri) as Team India coach in its profile of Jessy Raj and her development on the global stage.",
    publication: "The New Indian Express",
    sourceLabel: "The New Indian Express",
    url: "https://www.newindianexpress.com/states/andhra-pradesh/2024/Jul/14/guntur-skater-excels-on-global-stage-3",
    category: "press",
    scope: "state",
    coaches: ["Simhadri"],
  },
  {
    id: "jessy-nz-gold-lokesh-2024",
    year: 2024,
    yearLabel: "2024",
    title: "International gold in New Zealand and ministerial recognition",
    summary:
      "After Jessy Raj won gold representing India in New Zealand, Simhadri accompanied her to meet Andhra Pradesh minister Nara Lokesh.",
    publication: "The New Indian Express",
    sourceLabel: "The New Indian Express",
    url: "https://www.newindianexpress.com/states/andhra-pradesh/2024/Jun/27/andhra-minister-lokesh-assures-recognition-for-sportspersons-of-state",
    category: "press",
    scope: "state",
    coaches: ["Simhadri"],
  },
  {
    id: "yukti-nationals-gold-2023",
    year: 2023,
    yearLabel: "2023",
    title: "Profile of national gold medallist Yukti Vaisyaraj",
    summary:
      "Yukti named Simhadri as her coach in a feature highlighting her artistic skating gold at the 58th Nationals in 2021.",
    publication: "The New Indian Express",
    sourceLabel: "The New Indian Express",
    url: "https://www.newindianexpress.com/good-news/2023/May/13/13-year-old-child-prodigy-fromvisakhapatnam-skates-to-glory-2574986.html",
    category: "press",
    scope: "national",
    coaches: ["Simhadri"],
  },
  {
    id: "toi-vizag-skating-meet-2022",
    year: 2022,
    yearLabel: "2022",
    title: "Visakhapatnam district roller skating league meet",
    summary:
      "The Times of India reported on the district-level roller skating league hosted at Shivaji Park and VUDA Park, listing coach S. Lakshmana Rao as a key contact.",
    publication: "The Times of India",
    sourceLabel: "The Times of India",
    url: "https://timesofindia.indiatimes.com/city/visakhapatnam/roller-skating-meet/articleshow/89335000.cms",
    category: "press",
    scope: "local",
    coaches: ["Seelam Lakshman"],
  },
  {
    id: "yovizag-sameeksha-ice-2019",
    year: 2019,
    yearLabel: "2019",
    title: "Andhra Pradesh dominates 16th National Ice Skating Championship",
    summary:
      "Yo! Vizag highlighted Visakhapatnam skater Sameeksha Pondala winning bronze in Juvenile Girls (below 10 years) at the 16th National Ice Skating Championship in Gurgaon.",
    publication: "Yo! Vizag",
    sourceLabel: "Yo! Vizag",
    url: "https://www.yovizag.com/andhra-pradesh-dominates-national-ice-skating-championship/",
    category: "press",
    scope: "local",
    coaches: [],
  },
  {
    id: "venu-asian-championship-2018",
    year: 2018,
    yearLabel: "2018",
    title: "Fourth place at the 18th Asian Roller Skating Championship",
    summary:
      "Yo! Vizag reported that D. Venu Vardhan placed fourth representing India at the 18th Asian Roller Skating Championship in Namwon, South Korea.",
    publication: "Yo! Vizag",
    sourceLabel: "Yo! Vizag",
    url: "https://www.yovizag.com/visakhapatnam-skaters-asian-skating-championship/",
    category: "press",
    scope: "international",
    coaches: ["Venu Vardhan"],
  },
  {
    id: "hari-kamal-asian-bronze-2018",
    year: 2018,
    yearLabel: "2018",
    title: "Asian bronze medallist Hari Kamal Naidu",
    summary:
      "Little Angels School named Simhadri among the coaches who guided Hari Kamal Naidu to bronze in compulsory figures at the 18th Asian Roller Skating Championship in Namwon.",
    publication: "Little Angels School",
    sourceLabel: "Little Angels School",
    url: "https://www.littleangels.org.in/mvp/latest_news/view/116",
    category: "press",
    scope: "local",
    coaches: ["Simhadri"],
  },
  {
    id: "toi-aspl-shivaji-park-2016",
    year: 2016,
    yearLabel: "2016",
    title: "Visakhapatnam hosts Artistic Skating Premier League",
    summary:
      "The Times of India covered the launch of the Artistic Skating Premier League across VUDA Park and Shivaji Park, naming Ch. Simhadri among the four team coaches.",
    publication: "The Times of India",
    sourceLabel: "The Times of India",
    url: "https://timesofindia.indiatimes.com/city/visakhapatnam/city-to-host-artistic-skating-premier-league/articleshow/52898483.cms",
    category: "press",
    scope: "local",
    coaches: ["Simhadri"],
  },
  {
    id: "aspl-shivaji-park-2016",
    year: 2016,
    yearLabel: "2016",
    title: "Inaugural Artistic Skating Premier League at Shivaji Park",
    summary:
      "Simhadri coached the Panthers in the first Artistic Skating Premier League hosted at Shivaji Park in Visakhapatnam.",
    publication: "Deccan Chronicle",
    sourceLabel: "Deccan Chronicle",
    url: "https://www.deccanchronicle.com/amp/sports/in-other-news/260616/artistic-skating-league-in-visakhapatnam.html",
    category: "press",
    scope: "local",
    coaches: ["Simhadri"],
  },
  {
    id: "lakshman-arun-kumar-profile",
    year: null,
    yearLabel: "Feature",
    title: "Early coach of national champion Rayudu Arun Kumar",
    summary:
      "Arun Kumar began training under Seelam Lakshman and went on to represent India at the 2014 Asian artistic skating championships in China.",
    publication: "Yo! Vizag",
    sourceLabel: "Yo! Vizag",
    url: "https://www.yovizag.com/meet-arun-kumar-a-national-roller-skating-champion-from-vizag/",
    category: "press",
    scope: "local",
    coaches: ["Seelam Lakshman"],
  },
  {
    id: "uni-world-championship-selection",
    year: null,
    yearLabel: "UNI Report",
    title: "World championship selection in Australia",
    summary:
      "A United News of India report quoted the academy’s T. Saraswathi on skater Devi Harini’s selection for the world championship in Australia and S. Laxman Rao’s appointment as India’s coach.",
    publication: "United News of India",
    sourceLabel: "United News of India via myKhel",
    url: "https://www.mykhel.com/more-sports/city-skater-coach-for-world-roller-skating-meet-051478.html",
    category: "press",
    scope: "international",
    coaches: ["Seelam Lakshman"],
  },

  // Official federation & institutional records (8)
  {
    id: "rsfi-international-referee",
    year: null,
    yearLabel: "Directory",
    title: "International artistic skating referee",
    summary:
      "The Roller Skating Federation of India lists Lakshman Rao (Seelam Lakshman) as an international referee in artistic skating.",
    publication: "RSFI",
    sourceLabel: "RSFI referee directory",
    url: "https://indiaskate.com/referees/",
    category: "official",
    scope: "national",
    coaches: ["Seelam Lakshman"],
  },
  {
    id: "aprsa-pre-nationals-camp-2023",
    year: 2023,
    yearLabel: "2023",
    title: "Andhra Pradesh pre-Nationals artistic coaching camp",
    summary:
      "The Andhra Pradesh Roller Skating Association appointed Simhadri as one of the artistic coaches preparing skaters for the 61st Nationals.",
    publication: "APRSA",
    sourceLabel: "APRSA coaching camp circular",
    archivedNote: "APRSA circular (archived)",
    category: "official",
    scope: "state",
    coaches: ["Simhadri"],
  },
  {
    id: "aprsa-trials-chair-2022",
    year: 2022,
    yearLabel: "2022",
    title: "Chair of artistic technical officials, AP state trials",
    summary:
      "Seelam Lakshman chaired the artistic technical officials at the 34th AP Inter-District Championship, which also served as the state trials for the 60th Nationals.",
    publication: "APRSA",
    sourceLabel: "APRSA officials list",
    archivedNote: "APRSA officials list (archived)",
    category: "official",
    scope: "state",
    coaches: ["Seelam Lakshman"],
  },
  {
    id: "aprsa-quartet-gold-2021",
    year: 2021,
    yearLabel: "2021",
    title: "Senior quartet state gold medal",
    summary:
      "Manideep (Mani) and Venu Vardhan skated in the Visakhapatnam quartet that won senior gold at the 33rd AP Inter-District Championship.",
    publication: "APRSA",
    sourceLabel: "APRSA quartet results",
    archivedNote: "APRSA results (archived)",
    category: "official",
    scope: "state",
    coaches: ["Mani", "Venu Vardhan"],
  },
  {
    id: "aprsa-solo-dance-bronze-2021",
    year: 2021,
    yearLabel: "2021",
    title: "Senior men’s solo dance bronze medal",
    summary:
      "The Andhra Pradesh Roller Skating Association records Medabala Manideep (Mani) of Visakhapatnam as the senior men’s solo dance bronze medallist at the 33rd AP Inter-District Championship.",
    publication: "APRSA",
    sourceLabel: "APRSA solo dance results",
    archivedNote: "APRSA results (archived)",
    category: "official",
    scope: "state",
    coaches: ["Mani"],
  },
  {
    id: "rsfi-56th-nationals-venue-2018",
    year: 2018,
    yearLabel: "2018",
    title: "National artistic skating hosted at Shivaji Park",
    summary:
      "RSFI’s report on the 56th Nationals identifies Shivaji Park Skating Rink, where IARSA trains, as the venue for the artistic events.",
    publication: "RSFI",
    sourceLabel: "RSFI championship report",
    url: "https://indiaskate.com/wp-content/uploads/2021/10/03_03_56NRSC_REPORT_2018-.pdf#page=3",
    category: "official",
    scope: "national",
    coaches: [],
  },
  {
    id: "rsfi-56th-nationals-venu-silver-2018",
    year: 2018,
    yearLabel: "2018",
    title: "National free skating silver at the 56th Nationals",
    summary:
      "RSFI records Dourla Venu Vardhan as the silver medallist in the 16+ boys’ free skating event at the 56th Nationals in Visakhapatnam.",
    publication: "RSFI",
    sourceLabel: "RSFI artistic results",
    url: "https://indiaskate.com/wp-content/uploads/2019/01/22-ARTISTIC-RESULTS.pdf#page=1",
    category: "official",
    scope: "national",
    coaches: ["Venu Vardhan"],
  },
  {
    id: "sitam-manohar-state-first-2016",
    year: 2016,
    yearLabel: "2016",
    title: "First place at a state-level skating championship",
    summary:
      "A 2016 SITAM newsletter records that K. V. M. Manohar placed first in a state-level skating championship while studying mechanical engineering.",
    publication: "SITAM",
    sourceLabel: "SITAM newsletter",
    url: "https://sitam.co.in/SITAM%20NEWS%20LETTER.pdf#page=16",
    category: "official",
    scope: "local",
    coaches: ["K V M Manohar"],
  },

  // Video archive (2)
  {
    id: "natgeo-independence-day-2020",
    year: 2020,
    yearLabel: "2020",
    title: "Independence Day student interviews",
    summary:
      "In its own video archive, IARSA identifies a clip of its students as interviews by National Geographic for Independence Day 2020.",
    publication: "IARSA Archive",
    sourceLabel: "IARSA video archive",
    url: "https://www.youtube.com/@indianamateurrollerskating8061/videos",
    category: "media",
    scope: "national",
    coaches: [],
  },
  {
    id: "venu-asian-footage",
    year: 2018,
    yearLabel: "2018",
    title: "Asian Championships programme footage",
    summary:
      "IARSA’s video archive includes Venu Vardhan’s short and long quad programmes from the 18th Asian Championships in Namwon.",
    publication: "IARSA Archive",
    sourceLabel: "IARSA video archive",
    url: "https://www.youtube.com/@indianamateurrollerskating8061/videos",
    category: "media",
    scope: "international",
    coaches: ["Venu Vardhan"],
  },
];

export function pressActionLabel(item: PressItem): string {
  if (!item.url) return "Archived record";
  if (item.url.toLowerCase().includes(".pdf")) return "Open PDF";
  if (item.category === "media") return "Watch";
  return "Read article";
}

export function pressCountForCoach(name: string): number {
  return PRESS_ITEMS.filter((item) => item.coaches?.includes(name)).length;
}
