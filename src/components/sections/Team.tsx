import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TEAM } from "@/data/team";

export function Team() {
  return (
    <section id="team" className="roster wrap">
      <div>
        <span className="kicker">At Shivaji Park</span>
        <h2>
          Our <em>coaches.</em>
        </h2>
        <Link className="textLink" href="/coaches">
          Meet the coaches <ArrowRight />
        </Link>
      </div>
      <ul>
        {TEAM.map(({ name, role }, i) => (
          <li key={name}>
            <div className="rosterNameRow">
              <small>0{i + 1}</small>
              <span>{name}</span>
            </div>
            <span className="rosterRole">{role}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
