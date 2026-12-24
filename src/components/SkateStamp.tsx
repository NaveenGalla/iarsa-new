export function SkateStamp() {
  return (
    <svg viewBox="0 0 140 140" className="stamp" aria-hidden="true">
      <defs>
        <path id="seal" d="M70 70m-51 0a51 51 0 1 1 102 0a51 51 0 1 1 -102 0" />
      </defs>
      <path
        fill="currentColor"
        d={
          Array.from({ length: 64 }, (_, i) => {
            const r = i % 2 ? 63 : 69,
              a = (i * Math.PI) / 32;
            return (
              (i ? "L" : "M") +
              (70 + Math.cos(a) * r).toFixed(3) +
              " " +
              (70 + Math.sin(a) * r).toFixed(3)
            );
          }).join("") + "Z"
        }
      />
      <g fill="#151515">
        <text fontSize="10.4" fontWeight="900" letterSpacing="1.45">
          <textPath href="#seal" textLength="318">
            IARSA SKATING ACADEMY • VISAKHAPATNAM •{" "}
          </textPath>
        </text>
        <g transform="rotate(-14 70 70)">
          <path d="M50 41h25l1 15q2 11 21 14q10 2 10 13H48q-2-11 2-20Z" />
          <path
            fill="none"
            stroke="var(--red)"
            strokeWidth="3"
            d="M66 49h12M67 56h11M69 63h12M73 70h14"
          />
          <path
            stroke="currentColor"
            strokeWidth="3"
            d="M30 53h15M23 61h21M30 69h13M48 87h57"
            style={{ color: "#151515" }}
          />
          {[58, 92].map((x) => (
            <g key={x}>
              <circle cx={x} cy="95" r="8" />
              <circle cx={x} cy="95" r="2.5" fill="var(--red)" />
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
