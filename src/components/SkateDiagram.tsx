const wheels = [
  { cx: 140, label: "Front wheels" },
  { cx: 186, label: "" },
  { cx: 318, label: "Rear wheels" },
  { cx: 364, label: "" },
];

const parts = [
  { n: "Boot", x: 262, y: 56, tx: 262, ty: 6 },
  { n: "Plate", x: 374, y: 164, tx: 436, ty: 120 },
  { n: "Toe stop", x: 98, y: 168, tx: 70, ty: 214 },
  { n: "Trucks", x: 163, y: 176, tx: 150, ty: 252 },
  { n: "Wheels (4)", x: 341, y: 196, tx: 400, ty: 252 },
];

export function SkateDiagram() {
  return (
    <figure className="skateDiagram">
      <svg
        viewBox="0 -10 480 290"
        role="img"
        aria-label="Diagram of a quad roller skate: boot, plate, toe stop, two trucks and four wheels"
      >
        {/* floor + moving track */}
        <line
          className="sdTrack"
          x1="20"
          y1="226"
          x2="460"
          y2="226"
          stroke="#14141355"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <g className="sdBody">
          {/* boot */}
          <path
            d="M150 138 L150 82 Q150 70 162 70 L214 70 L222 36 Q224 28 234 28 L286 28 Q298 28 298 40 L300 120 Q372 128 372 152 L372 158 L110 158 L104 148 Q104 138 150 138Z"
            fill="#f7f6f0"
            stroke="var(--accent)"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          {/* stripes */}
          <path d="M120 150 H362" stroke="var(--red)" strokeWidth="5" />
          <path d="M128 142 H350" stroke="var(--accent)" strokeWidth="3" />
          {/* laces */}
          {[44, 58, 72, 86, 100].map((y) => (
            <line
              key={y}
              x1="236"
              y1={y}
              x2="284"
              y2={y + 4}
              stroke="var(--accent)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}
          {/* plate */}
          <rect
            x="108"
            y="158"
            width="268"
            height="12"
            rx="5"
            fill="#141413"
          />
          {/* trucks */}
          <path d="M163 170 L150 196 H196 L186 170Z" fill="#4a5a55" />
          <path d="M331 170 L318 196 H374 L360 170Z" fill="#4a5a55" />
          {/* toe stop */}
          <rect x="94" y="164" width="12" height="22" rx="3" fill="#ff4b29" />
          {/* wheels */}
          {wheels.map((w) => (
            <g key={w.cx}>
              <circle cx={w.cx} cy="200" r="26" fill="#ff7a2e" />
              <circle cx={w.cx} cy="200" r="9" fill="#141413" />
              <g className="sdWheel">
                <circle
                  cx={w.cx}
                  cy="200"
                  r="17"
                  fill="none"
                  stroke="#f7f6f0"
                  strokeWidth="3"
                  strokeDasharray="6 8"
                />
              </g>
            </g>
          ))}
        </g>
        {/* callouts, shown one at a time */}
        {parts.map((p, i) => (
          <g className="sdLabel" key={p.n} style={{ ["--i" as string]: i }}>
            <line x1={p.x} y1={p.y} x2={p.tx} y2={p.ty < p.y ? p.ty + 6 : p.ty - 12} />
            <circle cx={p.x} cy={p.y} r="3.5" />
            <text x={p.tx} y={p.ty} textAnchor="middle">
              {p.n}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        A quad skate: two wheels in front, two behind, plus a toe stop for
        control.
      </figcaption>
    </figure>
  );
}
