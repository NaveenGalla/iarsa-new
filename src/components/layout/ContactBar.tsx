"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, Phone } from "lucide-react";
import { SITE } from "@/data/site";
import { GENERAL_ENQUIRY, telLink, whatsappLink } from "@/shared/contact";
import styles from "./ContactBar.module.css";

/* Sections with their own controls at the bottom of the screen. */
const BUSY = ".campaign, .jr, body > footer";

function Bar() {
  const [clear, setClear] = useState(false);

  useEffect(() => {
    const covering = new Set<Element>();
    const sections = document.querySelectorAll(BUSY);
    // Only the strip the bar would sit on matters.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) covering.add(entry.target);
          else covering.delete(entry.target);
        }
        setClear(covering.size === 0);
      },
      { rootMargin: "-88% 0px 0px 0px" },
    );
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <div className={styles.bar} data-clear={clear || undefined}>
      <a
        href={whatsappLink(GENERAL_ENQUIRY)}
        target="_blank"
        rel="noopener noreferrer"
      >
        <MessageCircle size={18} aria-hidden="true" /> WhatsApp
      </a>
      <a href={telLink(SITE.phone)}>
        <Phone size={18} aria-hidden="true" /> Call
      </a>
    </div>
  );
}

export function ContactBar() {
  const path = usePathname();
  // The arcade needs the whole screen; the contact page has these links already.
  if (path.startsWith("/games") || path.startsWith("/contact")) return null;
  return <Bar key={path} />;
}
