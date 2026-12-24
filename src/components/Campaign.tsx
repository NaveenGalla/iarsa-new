"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ArrowLeft, ArrowRight, Play, Trophy } from "lucide-react";
import { Skate } from "./Skate";

export function Campaign() {
  const [step, setStep] = useState(0);
  const inline = Math.abs(step % 2) === 1;
  return (
    <section className={"campaign" + (inline ? " reverse" : "")}>
      <div className="surface" />
      <h1>
        <span>Skate</span> <span>Vizag</span>
      </h1>
      <div key={step} className="showpiece">
        <Skate inline={inline} />
      </div>
      <div className="posterIntro">
        <Link href="/achievements/nationals-2026" className="heroAwardPill">
          <Trophy size={13} />
          <span>64th Nationals 2026 · 45 Medals (100%)</span>
          <ArrowUpRight size={14} />
        </Link>
        <p>
          Indian Amateur
          <br />
          Roller Skating Academy
        </p>
        <Link href="#programs" className="btn">
          Find a class <ArrowUpRight />
        </Link>
      </div>
      <div className="switcher">
        <Link aria-live="polite" href={inline ? "/slalom" : "/artistic"}>
          <small>0{inline ? 2 : 1} / 02</small>
          {inline ? "Freestyle slalom" : "Artistic skating"}{" "}
          <ArrowUpRight size={19} />
        </Link>
        <div>
          <button
            aria-label="Previous discipline"
            onClick={() => setStep(step - 1)}
          >
            <ArrowLeft />
          </button>
          <button
            aria-label="Next discipline"
            onClick={() => setStep(step + 1)}
          >
            <ArrowRight />
          </button>
        </div>
      </div>
      <Link className="watch" href="#gallery">
        <Play fill="currentColor" size={13} /> Watch IARSA
      </Link>
    </section>
  );
}
