import styles from "./WheelCursor.module.css";

export function Butterfly() {
  return (
    <g stroke="#203044" strokeWidth="1.45" strokeLinejoin="round">
      <g className={styles.wings}>
        {[-1, 1].map((side) => (
          <g key={side} transform={`scale(${side} 1)`}>
            <path d="M1 0C8 -4 15 1 11 8C8 14 2 9 1 3Z" fill="#42ded7" />
            <path d="M1 2C1 -6 9 -15 15 -12C19 -10 15 1 8 2Z" fill="#ff588c" />
            <path d="M3 0Q6 -7 12 -8Q11 -2 3 0" fill="#ffda48" stroke="none" />
            <circle cx="13.3" cy="-9.4" r="1.5" fill="#fff" stroke="none" />
            <circle cx="7.5" cy="5.5" r="1.7" fill="#fffbd5" stroke="none" />
          </g>
        ))}
      </g>
      <path
        d="M0 -4Q-1 -9 -5 -10M0 -4Q1 -9 5 -10"
        fill="none"
        strokeLinecap="round"
      />
      <ellipse cy="2" rx="1.8" ry="6" fill="#ffbd18" />
      <circle cy="-4" r="2.2" fill="#203044" />
    </g>
  );
}

export function MobileButterfly() {
  return (
    <div className={styles.flight} aria-hidden="true">
      <svg
        viewBox="-20 -20 40 40"
        width="42"
        height="42"
        data-skate-butterfly=""
      >
        <Butterfly />
      </svg>
    </div>
  );
}
