import "@fontsource/barlow-condensed/latin-800-italic.css";
import "@fontsource-variable/manrope";
import "./globals.css";
import "@fontsource/anton/latin-400.css";
import "./rink.css";
import "./campaign.css";
import "./journey.css";
import "./logo.css";
import "./theme.css";
import "./mobile.css";
import { Nav, Brand } from "@/components/layout/Nav";
import { ContactBar } from "@/components/layout/ContactBar";
import { WheelCursor } from "@/components/WheelCursor";
import { SITE } from "@/data/site";
import { GENERAL_ENQUIRY, telLink, whatsappLink } from "@/shared/contact";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        {/* Apply the saved theme before first paint, so pages don't flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              'try{var t=localStorage.getItem("iarsa-home-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}',
          }}
        />
      </head>
      <body id="top">
        <WheelCursor />
        <Nav />
        <main>{children}</main>
        <footer>
          <div className="footHeadline wrap">
            <Link href="/contact">
              Skate with us <ArrowUpRight />
            </Link>
          </div>
          <div className="wrap">
            <div>
              <Brand logo="full" />
              <p>{SITE.fullName}</p>
              <p>
                <a href={SITE.mapLink}>{SITE.address}</a>
              </p>
            </div>
            <div>
              <span className="kicker">Training</span>
              <Link href="/artistic">Artistic skating</Link>
              <Link href="/slalom">Freestyle slalom</Link>
              <Link href="/programs">Class schedule</Link>
              <Link href="/games">Skating arcade</Link>
            </div>
            <div>
              <span className="kicker">Academy</span>
              <Link href="/achievements">Achievements (979 medals)</Link>
              <Link href="/achievements/nationals-2026">64th Nationals 2026</Link>
              <Link href="/#about">About IARSA</Link>
              <Link href="/coaches">Coaches</Link>
              <Link href="/press">Press &amp; news</Link>
              <Link href="/#gallery">Video archive</Link>
              <Link href="/#about-faq">Parent questions</Link>
              <a href={SITE.instagram}>
                Instagram <ArrowUpRight size={14} />
              </a>
              <a href={SITE.facebook}>
                Facebook <ArrowUpRight size={14} />
              </a>
              <a href={SITE.youtube}>
                YouTube <ArrowUpRight size={14} />
              </a>
            </div>
            <div>
              <span className="kicker">Get in touch</span>
              <a
                href={whatsappLink(GENERAL_ENQUIRY)}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp <ArrowUpRight size={14} />
              </a>
              <a href={telLink(SITE.phone)}>{SITE.phone}</a>
              <a href={telLink(SITE.phone2)}>{SITE.phone2}</a>
              <a href={"mailto:" + SITE.email}>{SITE.email}</a>
              <Link className="btn" href="/contact">
                Join academy <ArrowUpRight />
              </Link>
            </div>
          </div>
        </footer>
        <ContactBar />
      </body>
    </html>
  );
}
