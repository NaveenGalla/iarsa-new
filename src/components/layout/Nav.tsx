"use client";
import { useState } from "react";
import Link from "next/link";

import { ArrowUpRight, Gamepad2, Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { LogoMark } from "@/components/LogoMark";
import { ThemeSelect } from "./ThemeSelect";
export function Brand({ logo }: { logo?: "small" | "full" }) {
  return (
    <Link href="/" className="brand" aria-label="IARSA home">
      <LogoMark size={logo} />
      IARSA
    </Link>
  );
}
export function Nav() {
  const [open, toggle] = useState(false);
  const path = usePathname();
  const isHome = path === "/";
  return (
    <header
      className={isHome ? "masthead homeNav" : "masthead"}
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
      }}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) toggle(false);
      }}
    >
      <Brand />
      <nav id="links" className={open ? "open" : ""}>
        {Object.entries({
          "/programs": "Classes",
          "/#disciplines": "Disciplines",
          "/coaches": "Coaches",
          "/journey": "Journey",
          "/achievements": "Achievements",
          "/#gallery": "Videos",
          "/games": "Arcade",
        }).map(([href, label]) => {
          const isCurrent =
            path === href ||
            (href === "/achievements" && path.startsWith("/achievements")) ||
            (href === "/#disciplines" &&
              (path === "/artistic" || path === "/slalom"));
          return (
            <Link
              key={href}
              href={href}
              aria-current={isCurrent ? "page" : undefined}
            >
              {href === "/games" && <Gamepad2 size={21} />}
              {label}
            </Link>
          );
        })}
        <Link className="navMobileJoin" href="/contact">
          Join us <ArrowUpRight size={16} />
        </Link>
      </nav>
      <ThemeSelect />
      <Link className="btn" href="/contact">
        Join us <ArrowUpRight />
      </Link>
      <button
        className="menu"
        aria-controls="links"
        aria-expanded={open}
        aria-label="Menu"
        onClick={() => toggle(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </header>
  );
}
