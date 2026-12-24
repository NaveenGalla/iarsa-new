import { pageMetadata } from "@/shared/seo";
import { Campaign } from "@/components/Campaign";
import { AchievementsStrip } from "@/components/AchievementsStrip";
import { Choices } from "@/components/Styles";
import { NationalsSpotlight } from "@/components/NationalsSpotlight";
import Link from "next/link";
import { ArrowRight, Gamepad2, Plus } from "lucide-react";
import { ClassFinder } from "@/components/ClassFinder";
import { FAQ } from "@/data/faq";

import { Team } from "@/components/sections/Team";
import { Films } from "@/components/Films";
import { Journey } from "@/components/Journey";

export const metadata = pageMetadata("/");

export default function Home() {
  return (
    <>
      <Campaign />
      <AchievementsStrip />
      <Choices />
      <ClassFinder />
      <Journey />
      <NationalsSpotlight />
      <section className="academy wrap" id="about">
        <div className="since">
          <span>Visakhapatnam, India</span>
          <strong>2016</strong>
          <span>Year founded</span>
        </div>
        <div>
          <span className="kicker">
            <i />
            The academy
          </span>
          <h2>
            Our home <em>rink.</em>
          </h2>
          <p>
            At Shivaji Park in MVP Colony, we help new skaters find their
            balance and guide experienced skaters through the turns and spins of
            a competition routine.
          </p>
          <p>
            We teach with safety, fair play and encouragement at the centre of
            every session. IARSA skaters have earned 979 medals across district,
            state, national and international championships.
          </p>
          <div className="aboutLinks">
            <Link className="textLink" href="/contact#visit">
              Plan a visit <ArrowRight />
            </Link>
            <Link className="textLink" href="/achievements">
              View 979 medals <ArrowRight />
            </Link>
          </div>
        </div>
      </section>
      <Team />
      <Films />
      <Link href="/games" className="arcadeStrip">
        <div className="wrap">
          <Gamepad2 />
          <h2>Skating arcade</h2>
          <span>Play two skating games</span>
          <ArrowRight />
        </div>
      </Link>
      <section className="wrap duo" id="about-faq">
        <div>
          <span className="kicker">For families</span>
          <h2>
            Before your
            <br />
            <em>first class.</em>
          </h2>
          <Link href="/contact" className="textLink">
            Ask the academy <ArrowRight />
          </Link>
        </div>
        <div>
          {FAQ.map((f) => (
            <details name="families" key={f.question}>
              <summary>
                {f.question}
                <Plus size={20} />
              </summary>
              <p>{f.answer}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
