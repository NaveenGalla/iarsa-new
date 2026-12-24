import { SITE } from "./site";
export type FaqItem = { question: string; answer: string };
export const FAQ: FaqItem[] = [
  {
    question: "Can I start without skating experience?",
    answer:
      "Yes. Beginners of all ages can learn to balance, turn and stop. Choose a morning or evening session and check availability with the academy.",
  },
  {
    question: "Which days can beginners skate?",
    answer:
      "Tuesday, Wednesday, Friday, Saturday and Sunday. Sessions run from 5 to 6:30 in the morning and again in the evening. There’s no beginner class on Monday or Thursday.",
  },
  {
    question: "How do artistic and slalom differ?",
    answer:
      "Artistic skaters build routines to music with steps, spins and spirals. Slalom skaters weave between cones on inline skates. Contact the academy for slalom times.",
  },
  { question: "Where is the rink?", answer: SITE.address + "." },
  {
    question: "Can students compete?",
    answer:
      "Yes. IARSA skaters have competed at district, state, national and international events. Ask the team about preparing a routine for competition.",
  },
  {
    question: "How do I check availability?",
    answer:
      "WhatsApp or call " +
      SITE.phone +
      ", call " +
      SITE.phone2 +
      ", or email " +
      SITE.email +
      ". Include your preferred session and skating experience.",
  },
];
