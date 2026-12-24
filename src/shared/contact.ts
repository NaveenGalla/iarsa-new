import { SITE } from "@/data/site";

export function whatsappLink(message: string) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function telLink(number: string) {
  return "tel:" + number.replaceAll(" ", "");
}

export const GENERAL_ENQUIRY =
  "Hi IARSA! I'd like to know more about your skating classes.";
