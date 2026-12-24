import Image from "next/image";
import Link from "next/link";
import artistic from "../../public/artistic.webp";
import slalom from "../../public/slalom.webp";

import { MobileButterfly } from "./Butterfly";
import { Routine } from "./Routine";
import { Skate } from "./Skate";

import { ArrowRight, Gamepad2, ArrowUpRight, Play } from "lucide-react";
export const styles = [
  {
    title: "Artistic",
    image: artistic,

    description:
      "Combine spins, jumps and footwork on quad skates in a routine set to music.",
    moves: [
      [
        "Glide",
        "Balance on one quad skate while tracing a smooth curve across the court.",
      ],
      [
        "Spin",
        "Turn around a fixed point, then roll out of the spin on the beat.",
      ],
      [
        "Choreography",
        "Choose a song and match each movement to the music, from the first note to the final pose.",
      ],
    ],
    game: "Routine Remix",
  },
  {
    title: "Slalom",
    image: slalom,

    description:
      "Weave through cones on inline skates with quick feet, balance and rhythm.",
    moves: [
      [
        "Fish",
        "Both skates travel side by side, tracing a wavy path between cones.",
      ],
      [
        "Snake",
        "One skate leads and the other follows in its tracks around each cone.",
      ],
      [
        "Cross",
        "The feet cross between cones and open around the next one, drawing a chain of loops.",
      ],
    ],
    game: "Cone Dash",
  },
];
export function Choices({ games = false }: { games?: boolean }) {
  return (
    <section
      className={games ? "wrap gameList" : "wrap paths"}
      id={games ? "arcade" : "disciplines"}
    >
      {!games && (
        <div className="lineTitle">
          <h2>
            Two ways to <em>skate.</em>
          </h2>
          <div className="routineTools">
            <Link className="textLink" href="/programs">
              See all classes <ArrowUpRight />
            </Link>
          </div>
        </div>
      )}
      <div className="duo">
        {!games && <MobileButterfly />}
        {styles.map(({ title, image, game }, i) =>
          games ? (
            <Link key={title} className="gamePoster" href={"/games?play=" + i}>
              <Image src={image} alt="" />
              <span className="kicker">
                0{i + 1} &nbsp; / &nbsp; {i ? "20 gates" : "6 rounds"}
              </span>
              <div>
                <h3>{game}</h3>
                <p>
                  {i
                    ? "Steer through the gates and collect stars."
                    : "Watch the routine and repeat each move."}
                </p>
              </div>
              <b>
                <Play fill="currentColor" />
              </b>
            </Link>
          ) : (
            <Routine key={title} artistic={i === 0}>
              <span className="kicker">
                0{i + 1} &nbsp; / &nbsp; {i ? "Inline skates" : "Quad skates"}
              </span>
              <div className="routineCopy">
                <h3>{title}</h3>
                <p>
                  {i
                    ? "Weave through cones with quick, precise turns."
                    : "Balance on one foot and glide to the music."}
                </p>
              </div>
              <b>
                <ArrowUpRight />
              </b>
            </Routine>
          ),
        )}
      </div>
    </section>
  );
}
export function StylePage({ index }: { index: number }) {
  const { title, description, moves, game } = styles[index];
  return (
    <>
      <section className="discipline">
        <div className="wrap">
          <div>
            <span className="identity">
              {index ? "Inline skates" : "Quad skates"}
            </span>
            <h1>
              {index ? "Freestyle" : "Artistic"}
              <br />
              <em>{index ? "slalom" : "skating"}</em>
            </h1>
            <p>{description}</p>
            <Link className="btn" href="#technique">
              Explore technique <ArrowRight />
            </Link>
          </div>
          <Skate inline={!!index} />
        </div>
      </section>
      <section className="wrap skills" id="technique">
        <div>
          <span className="kicker">
            <i />
            {title} training
          </span>
          <h2>Learn the moves.</h2>
          <div className="moveRows">
            {moves.map(([name, info], i) => (
              <details key={name} open={i === 0} name="moves">
                <summary>
                  <small>0{i + 1}</small>
                  {name}
                </summary>
                <p>{info}</p>
              </details>
            ))}
          </div>
          <Link
            className="btn"
            href={index ? "/contact?program=Slalom" : "/programs"}
          >
            {index ? "Ask about slalom" : "View schedule"}
            <ArrowUpRight />
          </Link>
        </div>
        <Routine artistic={index === 0} />
      </section>
      <div className="wrap duo more">
        <Link href={"/games?play=" + index}>
          <Gamepad2 />
          Play {game}
          <ArrowRight />
        </Link>
        <Link href={index ? "/artistic" : "/slalom"}>
          Explore {styles[1 - index].title}
          <ArrowRight />
        </Link>
      </div>
    </>
  );
}
