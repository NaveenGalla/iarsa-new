"use client";
import { useEffect, useRef } from "react";
import arch from "../../public/logo/arch.webp";
import archText from "../../public/logo/archText.webp";
import skateL from "../../public/logo/skateL.webp";
import skateR from "../../public/logo/skateR.webp";
import ribbon from "../../public/logo/ribbon.webp";
import ribbonText from "../../public/logo/ribbonText.webp";
import wingL from "../../public/logo/wingL.webp";
import wingR from "../../public/logo/wingR.webp";
import body from "../../public/logo/body.webp";
import archSmall from "../../public/logo/small/arch.webp";
import archTextSmall from "../../public/logo/small/archText.webp";
import skateLSmall from "../../public/logo/small/skateL.webp";
import skateRSmall from "../../public/logo/small/skateR.webp";
import ribbonSmall from "../../public/logo/small/ribbon.webp";
import ribbonTextSmall from "../../public/logo/small/ribbonText.webp";
import wingLSmall from "../../public/logo/small/wingL.webp";
import wingRSmall from "../../public/logo/small/wingR.webp";
import bodySmall from "../../public/logo/small/body.webp";

/* The official IARSA seal: the original artwork, cleaned of scan noise and
   cut into layers. Every layer sits at its original position, so the last
   frame is the logo exactly as drawn; only the way each part arrives is
   animated. "small" is the same artwork with heavier lines, for the header. */
const FULL = { arch, archText, skateL, skateR, ribbon, ribbonText, wingL, wingR, body };
const SMALL: typeof FULL = {
  arch: archSmall,
  archText: archTextSmall,
  skateL: skateLSmall,
  skateR: skateRSmall,
  ribbon: ribbonSmall,
  ribbonText: ribbonTextSmall,
  wingL: wingLSmall,
  wingR: wingRSmall,
  body: bodySmall,
};

const layer = (name: string, src: { src: string }) => (
  <i
    className={"l-" + name}
    style={{ WebkitMaskImage: `url(${src.src})`, maskImage: `url(${src.src})` }}
  />
);

export function LogoMark({
  className = "",
  size = "small",
}: {
  className?: string;
  size?: "small" | "full";
}) {
  const art = size === "full" ? FULL : SMALL;
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    /* once the eagle has landed, drop the intro animations so hover can
       add a wingbeat without the intro replaying afterwards */
    const land = el.querySelector(".l-eagle");
    const settle = (e: Event) => {
      if (e.target === land) el.classList.add("done");
    };
    el.addEventListener("animationend", settle);
    if (!("IntersectionObserver" in window)) {
      el.classList.add("play");
      return () => el.removeEventListener("animationend", settle);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("play");
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      el.removeEventListener("animationend", settle);
    };
  }, []);
  return (
    <span ref={ref} className={"logoMark " + className} aria-hidden>
      {layer("skateL", art.skateL)}
      {layer("skateR", art.skateR)}
      {layer("arch", art.arch)}
      {layer("archText", art.archText)}
      {layer("ribbon", art.ribbon)}
      {layer("ribbonText", art.ribbonText)}
      <span className="l-eagle">
        {layer("wingL", art.wingL)}
        {layer("wingR", art.wingR)}
        {layer("body", art.body)}
      </span>
    </span>
  );
}
