import type { Metadata } from "next";
import { SITE } from "@/data/site";
import { siteUrl } from "./site-url";

const pages = {
  "/": {
    title: "Indian Amateur Roller Skating Academy",
    description:
      "Discover artistic roller skating and freestyle slalom in Visakhapatnam. Explore classes and play skating games with IARSA.",
  },
  "/artistic": {
    title: "Artistic skating",
    description:
      "Explore artistic roller skating at IARSA in Visakhapatnam, from foundational quad skills to spins, jumps and routines.",
  },
  "/slalom": {
    title: "Freestyle slalom",
    description:
      "Explore inline freestyle slalom at IARSA in Visakhapatnam and learn how skaters build footwork, balance and control through cones.",
  },
  "/programs": {
    title: "Class schedule",
    description:
      "Find IARSA roller skating classes, timings and training options at Shivaji Park in Visakhapatnam.",
  },
  "/contact": {
    title: "Contact",
    description:
      "Contact IARSA about roller skating classes or find the academy at Shivaji Park, MVP Colony, Visakhapatnam.",
  },
  "/coaches": {
    title: "Our coaches",
    description:
      "Meet the coaches of the Indian Amateur Roller Skating Academy at Shivaji Park, Visakhapatnam, led by founder Seelam Lakshman, Vice Chairman of Artistic Skating at RSFI.",
  },
  "/press": {
    title: "Press & news",
    description:
      "Newspaper articles, RSFI and APRSA records, and broadcast coverage of the Indian Amateur Roller Skating Academy (IARSA) and its coaches in Visakhapatnam.",
  },
  "/journey": {
    title: "The skating journey",
    description:
      "How a skater grows at IARSA, Visakhapatnam: from a first class for fun at Shivaji Park to performing, district and state medals, Nationals and, from age 13, the chance to skate for India.",
  },
  "/achievements": {
    title: "Achievements",
    description:
      "IARSA skaters have won 979 medals: 298 gold, 409 silver and 272 bronze, from district championships to international events, including 45 medals at the 64th Nationals 2026.",
  },
  "/achievements/nationals-2026": {
    title: "64th National Roller Skating Championship 2026 results",
    description:
      "IARSA, Visakhapatnam won 45 medals (17 gold, 18 silver, 10 bronze) at the 64th National Roller Skating Championship 2026 in Bengaluru, with 34/34 skaters winning medals.",
  },
  "/games": {
    title: "Skating arcade",
    description:
      "Play two IARSA roller skating games: Routine Remix and Shivaji Park Slalom 3D.",
  },
} as const;

type PublicPath = keyof typeof pages;

export const publicPaths = Object.keys(pages) as PublicPath[];

export function pageMetadata(path: PublicPath): Metadata {
  const page = pages[path];
  const title = path === "/" ? `${SITE.name} | ${page.title}` : `${page.title} | ${SITE.name}`;
  const { description } = page;
  const url = siteUrl(path);
  const image = siteUrl("/twilight.webp");

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: SITE.name,
      title,
      description,
      url,
      images: [{ url: image, width: 1672, height: 941 }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}
