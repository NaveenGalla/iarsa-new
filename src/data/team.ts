import type { StaticImageData } from "next/image";
import lakshmanPhoto from "../../public/coaches/seelam-lakshman-portrait.webp";
import simhadriPhoto from "../../public/coaches/simhadri-portrait.webp";
import manoharPhoto from "../../public/coaches/kvm-manohar.webp";
import venuPhoto from "../../public/coaches/venu-vardhan-namwon-2018.webp";
import maniPhoto from "../../public/coaches/mani.webp";

export interface SourcedHighlight {
  title: string;
  detail: string;
  source: string;
  url?: string;
}

export interface TeamMember {
  name: string;
  role: string;
  /* Optional profile details confirmed by the academy or supported by public records. */
  photo?: StaticImageData;
  photoCredit?: { label: string; url: string };
  bio?: string;
  focus?: string[];
  highlights?: SourcedHighlight[];
}

export const TEAM: TeamMember[] = [
  {
    name: "Seelam Lakshman",
    role: "Founder – IARSA · Vice Chairman – Artistic Skating, RSFI",
    photo: lakshmanPhoto,
    bio: "Seelam Lakshman founded IARSA in Visakhapatnam. His work in artistic roller skating spans coaching, refereeing and championship organisation.",
    highlights: [
      {
        title: "International artistic skating referee",
        detail: "Listed by the Roller Skating Federation of India as an international referee in artistic skating.",
        source: "RSFI referee directory",
        url: "https://indiaskate.com/referees/",
      },
      {
        title: "2025 · 63rd Nationals organising committee",
        detail: "Served on the organising committee for the 63rd National Roller Skating Championship in Visakhapatnam.",
        source: "The Hans India",
        url: "https://www.thehansindia.com/andhra-pradesh/63rd-natl-roller-skating-ampionship-to-witness-4000-skaters-in-action-1028965",
      },
      {
        title: "Early coach of Rayudu Arun Kumar",
        detail: "Guided Arun Kumar early on; he represented India at the 2014 Asian artistic skating championships in China.",
        source: "Yo! Vizag",
        url: "https://www.yovizag.com/meet-arun-kumar-a-national-roller-skating-champion-from-vizag/",
      },
    ],
  },
  {
    name: "Simhadri",
    role: "Senior Artistic Coach",
    photo: simhadriPhoto,
    bio: "Simhadri coaches artistic roller skating at IARSA. He has coached at Shivaji Park, worked with Andhra Pradesh’s national championship hopefuls and guided skaters who have medalled at national and international events.",
    highlights: [
      {
        title: "2026 · Three national silver medals for Jessy Raj",
        detail: "Guided Jessy Raj Mathrapu to silver in inline free skating, solo dance and couple dance at the 64th Nationals.",
        source: "The Hans India",
        url: "https://www.thehansindia.com/andhra-pradesh/skater-jessys-triple-silver-triumph-brings-laurels-to-ap-1153336",
      },
      {
        title: "2024 · Team India artistic coach profile",
        detail: "Identified as Team India coach Simhachalam Ch. in The New Indian Express profile of Jessy Raj.",
        source: "The New Indian Express",
        url: "https://www.newindianexpress.com/states/andhra-pradesh/2024/Jul/14/guntur-skater-excels-on-global-stage-3",
      },
      {
        title: "2023 · AP pre-Nationals camp & national gold medallist Yukti Vaisyaraj",
        detail: "Coached national artistic gold medallist Yukti Vaisyaraj and led AP’s pre-Nationals artistic training camp.",
        source: "The New Indian Express",
        url: "https://www.newindianexpress.com/good-news/2023/May/13/13-year-old-child-prodigy-fromvisakhapatnam-skates-to-glory-2574986.html",
      },
    ],
  },
  {
    name: "K V M Manohar",
    role: "Coach",
    photo: manoharPhoto,
    bio: "Coaches at IARSA’s Shivaji Park rink in Visakhapatnam, bringing state-level championship experience to daily training.",
    highlights: [
      {
        title: "2016 · First place at a state-level skating championship",
        detail: "A 2016 SITAM newsletter records that K. V. M. Manohar placed first while studying mechanical engineering.",
        source: "SITAM newsletter",
        url: "https://sitam.co.in/SITAM%20NEWS%20LETTER.pdf#page=16",
      },
    ],
  },
  {
    name: "Venu Vardhan",
    role: "Coach",
    photo: venuPhoto,
    photoCredit: {
      label: "Competition still · Namwon 2018",
      url: "https://www.youtube.com/watch?v=Hi2kjIVocCA",
    },
    bio: "National free skating silver medallist and Asian Championships finalist coaching artistic skaters at Shivaji Park.",
    highlights: [
      {
        title: "2018 · Fourth at the Asian Championships",
        detail: "Placed fourth at the 18th Asian Roller Skating Championship in Namwon, South Korea.",
        source: "Yo! Vizag",
        url: "https://www.yovizag.com/visakhapatnam-skaters-asian-skating-championship/",
      },
      {
        title: "2018 · National free skating silver",
        detail: "Silver medallist in the 16+ boys’ free skating event at the 56th Nationals in Visakhapatnam.",
        source: "RSFI artistic results",
        url: "https://indiaskate.com/wp-content/uploads/2019/01/22-ARTISTIC-RESULTS.pdf#page=1",
      },
    ],
  },
  {
    name: "Mani",
    role: "Coach",
    photo: maniPhoto,
    bio: "Listed as M. Manideep on the academy roster — a state quartet gold and solo dance bronze medallist coaching at Shivaji Park.",
    highlights: [
      {
        title: "2021 · Senior quartet state gold",
        detail: "Skated alongside Venu Vardhan in the Visakhapatnam quartet that won senior gold at the 33rd AP Inter-District Championship.",
        source: "APRSA quartet results",
      },
      {
        title: "2021 · Senior solo dance bronze",
        detail: "Bronze medallist in senior men’s solo dance at the 33rd AP Inter-District Championship.",
        source: "APRSA solo dance results",
      },
    ],
  },
];
