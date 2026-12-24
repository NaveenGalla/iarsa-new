import { useId } from "react";

const laces = [
  [253, 105, 58, -26],
  [252, 135, 58, -24],
  [251, 165, 60, -24],
  [254, 195, 61, -24],
  [261, 224, 62, -23],
  [278, 250, 61, -27],
  [302, 272, 54, -30],
  [329, 288, 51, -29],
  [357, 302, 46, -29],
  [385, 314, 43, -29],
];
const upper =
  "M110 71Q115 52 143 60Q197 81 247 52Q280 35 286 66L300 176Q311 223 345 247L439 294C478 308 527 301 542 348Q551 384 512 395Q425 420 309 395Q243 368 193 375L107 377Q88 356 99 311L118 224Q124 207 110 71Z";
const panels =
  "M112 85Q186 124 250 83L241 180Q240 251 327 305L395 337Q456 301 516 321M103 305Q169 269 222 313L301 384";

export function Skate({ inline = false }: { inline?: boolean }) {
  const id = useId().replaceAll(":", "");
  const paint = (key: string) => "url(#" + id + key + ")";
  const colors: Record<string, string[]> = {
    hide: inline
      ? ["#162126", "#434d50", "#142123", "#081112", "#3c4a4a", "#040b0c"]
      : ["#ded7c1", "#fffef3", "#f4f1df", "#c4bfac", "#fffef5", "#ada28e"],
    metal: [
      "#191d20",
      "#9ca4a7",
      "#f5faff",
      "#737474",
      "#242628",
      "#b4c1c1",
      "#323738",
    ],
    rubber: ["#101a1a", "#474e49", "#101616", "#050909"],
    sole: ["#2e1812", "#976040", "#563b2b", "#372118"],
    tyre: inline
      ? ["#fffaba", "#ffce27", "#e39100", "#794000"]
      : ["#ffad58", "#ff631c", "#de3606", "#771809"],
    trim: inline
      ? ["#ffe480", "#ffbb15", "#cf8000"]
      : [
          "var(--skate-trim-light, #138265)",
          "var(--skate-trim-mid, #005c48)",
          "var(--skate-trim-dark, #003a35)",
        ],
    cord: ["#fff", "#ece6d3", "#b9b29a"],
  };
  const wheel = (x: number, y: number, r: number) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${r / 60})`}>
      <rect
        x={inline ? -13 : -32}
        y="-60"
        width={inline ? 16 : 35}
        height="120"
        fill={paint("tyre")}
      />
      <ellipse cx={inline ? -13 : -32} rx="51" ry="60" fill={paint("tyre")} />
      <ellipse
        rx="53"
        ry="60"
        fill={paint("tyre")}
        stroke="#441905"
        strokeOpacity=".4"
      />
      <g transform="scale(.88 1)">
        <circle
          r="55"
          fill="none"
          stroke="#fff8d7"
          strokeOpacity=".65"
          strokeWidth="2"
        />
        <circle
          r="39"
          fill={paint("rubber")}
          stroke="#271b12"
          strokeWidth="3"
        />
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            transform={`rotate(${i * 36})`}
            d="M-4 19L-7 34H7L4 19Z"
            fill="#090e0c"
            stroke="#63635b"
            strokeWidth="1.4"
          />
        ))}
        <circle r="20" fill={paint("metal")} />
        <circle r="15" fill="#152120" />
        <path d="M-12 0L-6 -11H6L12 0L6 11H-6Z" fill={paint("metal")} />
        <circle r="6" fill="#202527" />
      </g>
    </g>
  );
  return (
    <svg className="boot" viewBox="0 0 600 600" aria-hidden="true">
      <defs>
        {Object.entries(colors).map(([name, stops]) => (
          <linearGradient
            key={name}
            id={id + name}
            x1="0"
            y1="0"
            x2={name === "hide" ? "0.27" : "0.08"}
            y2="1"
          >
            {stops.map((c, i) => (
              <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        ))}
        <clipPath id={id + "cut"}>
          <path d={upper} />
        </clipPath>
        <filter id={id + "grain"}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency=".62"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
      </defs>
      {!inline && (
        <g style={{ filter: "brightness(.55)" }}>
          {wheel(125, 474, 56)}
          {wheel(376, 489, 56)}
        </g>
      )}
      <path
        d="M103 366L107 419L218 417L232 386L314 416L512 404L524 383Z"
        fill={paint("sole")}
      />
      <path
        d="M112 417L510 402L487 440L152 451Z"
        fill={paint("metal")}
        stroke="#222"
        strokeWidth="3"
      />
      {!inline && (
        <>
          <path
            d="M142 439L190 501L232 434M395 433L441 509L480 422"
            fill={paint("metal")}
            stroke="#171919"
            strokeWidth="5"
          />
          <path d="M474 423L495 410L539 451L516 472Z" fill={paint("metal")} />
          <g transform="translate(532 461) rotate(-40)">
            <rect
              x="-33"
              y="-19"
              width="66"
              height="43"
              rx="10"
              fill={paint("rubber")}
            />
          </g>
          {wheel(198, 488, 61)}
          {wheel(452, 499, 61)}
        </>
      )}
      {inline && (
        <>
          <path d="M80 480L124 423L495 413L551 478Z" fill={paint("rubber")} />
          {[129, 253, 377, 501].map((x) => wheel(x, 486, 66))}
        </>
      )}
      <path
        d="M97 351Q180 332 330 379L546 355Q555 382 521 401Q428 429 309 406Q191 373 104 390Z"
        fill={paint("rubber")}
      />
      <path
        d="M188 87L289 34Q311 24 315 48L330 181Q344 238 438 288L473 336L265 284Z"
        fill={paint("trim")}
        stroke="#162420"
        strokeWidth="5"
      />
      <path d={upper} fill={paint("hide")} stroke="#3e3e36" strokeWidth="2" />
      <g clipPath={paint("cut")}>
        <path
          d="M80 237Q172 183 251 242L294 286Q186 221 75 289Z"
          fill={paint("trim")}
        />
        <path
          d="M75 299Q175 233 313 305Q180 255 75 319Z"
          fill={paint("trim")}
        />
        <path
          d="M108 64Q179 101 275 51"
          fill="none"
          stroke={paint("trim")}
          strokeWidth="19"
        />
        <path d={panels} fill="none" stroke="#776f60" strokeWidth="2" />
        <path
          d={panels}
          transform="translate(1 6)"
          fill="none"
          stroke={inline ? "#888" : "#948970"}
          strokeDasharray="4 3"
          strokeWidth="1.6"
        />
        <path
          d="M103 365Q195 351 308 384T550 365"
          fill="none"
          stroke="#867e70"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <rect width="600" height="430" filter={paint("grain")} opacity=".16" />
        <g
          transform="translate(169 163) rotate(-7)"
          fill={inline ? "#fff" : "#064938"}
        >
          <text
            fontFamily="Arial,sans-serif"
            fontWeight="1000"
            fontStyle="italic"
            fontSize="28"
            textAnchor="middle"
            letterSpacing="-1"
          >
            IARSA
          </text>
          <path d="M-34 8H34" stroke="#ed711f" strokeWidth="4" />
          <path d="M-34 12H34" stroke="#fff" strokeWidth="4" />
          <path d="M-34 16H34" stroke="#14864a" strokeWidth="4" />
        </g>
        {[0, 1, 2, 3, 4].map((i) => (
          <circle
            key={i}
            cx={425 + i * 17}
            cy={350 - i * 2}
            r="3.3"
            fill="#524f46"
          />
        ))}
      </g>
      {laces.map(([x, y, w, h]) => (
        <g key={y} transform={`translate(${x} ${y})`}>
          <circle r="12" fill={paint("metal")} />
          <circle r="8" fill="#272724" />
          <path
            d={`M0 3 Q${w * 0.7} ${h - 11} ${w} ${h + 3}`}
            fill="none"
            stroke="#151919"
            strokeWidth="14"
            opacity=".5"
          />
          <path
            d={`M0 0 Q${w * 0.7} ${h - 15} ${w} ${h}`}
            fill="none"
            stroke={paint("cord")}
            strokeWidth="12"
            strokeLinecap="round"
          />
        </g>
      ))}
      {inline && (
        <path
          d="M101 185L318 174L327 211L117 229Z"
          fill={paint("trim")}
          stroke="#132220"
          strokeWidth="5"
        />
      )}
    </svg>
  );
}
