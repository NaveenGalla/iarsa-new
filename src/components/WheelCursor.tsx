"use client";

import { useEffect, useRef } from "react";
import { Butterfly } from "./Butterfly";
import styles from "./WheelCursor.module.css";

const native =
  "input, textarea, select, [contenteditable], iframe, video, canvas, dialog, [data-native-cursor]";
const action = "a[href], button:enabled, summary, [role=button], label[for]";

interface TrailPoint {
  x: number;
  y: number;
  t: number;
  breakBefore?: boolean;
}

interface Sparkle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  born: number;
  size: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function getRearTrackPoint(x: number, y: number, fx: number, p: number) {
  const tailLx = -10.5;
  const tailLy = 7.5;
  const cos = Math.cos(p);
  const sin = Math.sin(p);
  const rx = tailLx * cos - tailLy * sin;
  const ry = tailLx * sin + tailLy * cos;
  return {
    x: x - 1 + 24 + rx * fx,
    y: y - 1 + 24 + ry,
  };
}

export function WheelCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bootRef = useRef<SVGGElement>(null);
  const wheelARef = useRef<SVGGElement>(null);
  const wheelBRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d");
    const enabled = matchMedia(
      "(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference) and (forced-colors: none)",
    );

    let viewW = window.innerWidth;
    let viewH = window.innerHeight;
    let previous: { x: number; y: number; time: number } | undefined;
    let curX = 0;
    let curY = 0;
    let lastMoveTime = 0;
    let lastFrame = performance.now();
    let rafId = 0;

    let targetFacing = 1;
    let flipX = 1;
    let targetPitch = 0;
    let pitchRad = 0;
    let wheelAngle = 0;
    let wheelVel = 0;
    let isAction = false;
    let butterfly = false;
    let isPressed = false;

    const trailPoints: TrailPoint[] = [];
    const sparkles: Sparkle[] = [];

    const resize = () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(viewW * dpr));
      canvas.height = Math.max(1, Math.floor(viewH * dpr));
      ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const applyBootTransform = () => {
      if (bootRef.current) {
        bootRef.current.style.transform = `scale(${flipX.toFixed(3)}, 1) rotate(${pitchRad.toFixed(3)}rad) scale(${isPressed ? 0.9 : 1})`;
      }
      const wheelTransform = `rotate(${wheelAngle.toFixed(3)}rad)`;
      if (wheelARef.current) wheelARef.current.style.transform = wheelTransform;
      if (wheelBRef.current) wheelBRef.current.style.transform = wheelTransform;
    };

    const stopLoop = () => {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const hide = () => {
      previous = undefined;
      isAction = false;
      isPressed = false;
      targetFacing = 1;
      flipX = 1;
      targetPitch = 0;
      pitchRad = 0;
      wheelVel = 0;
      trailPoints.length = 0;
      sparkles.length = 0;
      document.body.classList.remove(styles.rolling);
      butterfly = false;
      cursor.removeAttribute("data-butterfly");
      cursor.removeAttribute("data-action");
      cursor.removeAttribute("data-pressed");
      applyBootTransform();
      ctx?.clearRect(0, 0, viewW, viewH);
      stopLoop();
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;

      flipX += (targetFacing - flipX) * (1 - Math.pow(0.68, dt * 60));
      if (Math.abs(targetFacing - flipX) < 0.01) {
        flipX = targetFacing;
      }

      if (now - lastMoveTime > 120) {
        targetPitch *= Math.pow(0.88, dt * 60);
      }
      pitchRad += (targetPitch - pitchRad) * (1 - Math.pow(0.74, dt * 60));

      wheelVel *= Math.pow(0.92, dt * 60);
      if (Math.abs(wheelVel) < 0.001) wheelVel = 0;
      wheelAngle += wheelVel * dt * 60;

      applyBootTransform();

      if (ctx) {
        ctx.clearRect(0, 0, viewW, viewH);

        const maxTrailAge = 340;
        while (trailPoints.length && now - trailPoints[0].t > maxTrailAge) {
          trailPoints.shift();
        }

        if (trailPoints.length > 0) {
          const drawPoints: TrailPoint[] = [...trailPoints];
          if (!isAction && now - lastMoveTime < 90) {
            const liveTail = getRearTrackPoint(curX, curY, flipX, pitchRad);
            const last = drawPoints[drawPoints.length - 1];
            if (Math.hypot(liveTail.x - last.x, liveTail.y - last.y) < 38) {
              drawPoints.push({ x: liveTail.x, y: liveTail.y, t: now });
            }
          }

          if (drawPoints.length > 1) {
            ctx.save();
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.shadowBlur = 6;
            ctx.shadowColor = "rgba(255, 146, 45, 0.65)";

            for (let i = 1; i < drawPoints.length; i++) {
              const p0 = drawPoints[i - 1];
              const p1 = drawPoints[i];
              if (p1.breakBefore) continue;
              const life = clamp(1 - (now - p1.t) / maxTrailAge, 0, 1);

              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.strokeStyle =
                life > 0.45
                  ? `rgba(255, 189, 24, ${(life * 0.92).toFixed(2)})`
                  : `rgba(250, 104, 24, ${(life * 0.85).toFixed(2)})`;
              ctx.lineWidth = Math.max(1, life * 4.4);
              ctx.stroke();

              ctx.beginPath();
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo(p1.x, p1.y);
              ctx.strokeStyle = `rgba(255, 248, 215, ${(life * 0.85).toFixed(2)})`;
              ctx.lineWidth = Math.max(0.6, life * 1.6);
              ctx.stroke();
            }

            ctx.restore();
          }
        }

        const maxSparkleAge = 360;
        for (let i = sparkles.length - 1; i >= 0; i--) {
          const sp = sparkles[i];
          const age = now - sp.born;
          if (age > maxSparkleAge) {
            sparkles.splice(i, 1);
            continue;
          }
          const life = 1 - age / maxSparkleAge;
          const sx = sp.x + sp.vx * (age / 1000);
          const sy = sp.y + sp.vy * (age / 1000);
          const sz = sp.size * life;

          ctx.save();
          ctx.translate(sx, sy);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = `rgba(255, 219, 78, ${life.toFixed(2)})`;
          ctx.strokeStyle = `rgba(6, 46, 36, ${(life * 0.65).toFixed(2)})`;
          ctx.lineWidth = 0.8;
          ctx.fillRect(-sz, -sz, sz * 2, sz * 2);
          ctx.strokeRect(-sz, -sz, sz * 2, sz * 2);
          ctx.restore();
        }
      }

      if (
        trailPoints.length === 0 &&
        sparkles.length === 0 &&
        Math.abs(targetFacing - flipX) < 0.01 &&
        Math.abs(pitchRad) < 0.01 &&
        Math.abs(targetPitch) < 0.01 &&
        Math.abs(wheelVel) < 0.005
      ) {
        flipX = targetFacing;
        targetPitch = 0;
        pitchRad = 0;
        wheelVel = 0;
        applyBootTransform();
        rafId = 0;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const ensureRunning = () => {
      if (!rafId) {
        lastFrame = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    function updateTarget(target: Element) {
      const inside = !!target.closest("#disciplines");
      if (inside !== butterfly) {
        butterfly = inside;
        cursor.toggleAttribute("data-butterfly", butterfly);
        trailPoints.length = 0;
        ctx?.clearRect(0, 0, viewW, viewH);
      }
      isAction = !!target.closest(action);
      cursor.toggleAttribute("data-action", isAction);
    }

    // Scrolling can move a different section under a stationary mouse.
    function refreshTarget() {
      if (!previous) return;
      const target = document.elementFromPoint(curX, curY);
      if (!target || target.closest(native)) hide();
      else updateTarget(target);
    }

    function move(event: PointerEvent) {
      if (
        !enabled.matches ||
        event.pointerType !== "mouse" ||
        !(event.target instanceof Element) ||
        event.target.closest(native)
      ) {
        hide();
        return;
      }

      const { clientX: x, clientY: y } = event;
      const now = performance.now();

      curX = x;
      curY = y;
      updateTarget(event.target);
      isPressed = !!(event.buttons & 1);
      cursor.style.transform = `translate3d(${x}px,${y}px,0)`;
      cursor.toggleAttribute("data-pressed", isPressed);

      if (previous) {
        const dx = x - previous.x;
        const dy = y - previous.y;
        const dist = Math.hypot(dx, dy);
        const dtMs = Math.max(8, now - previous.time);
        const speed = dist / dtMs;

        if (dist > 0.35) {
          if (dx < -1.4) {
            targetFacing = -1;
          } else if (dx > 1.4) {
            targetFacing = 1;
          }

          const rawPitch = clamp(
            Math.atan2(dy, Math.max(0.8, Math.abs(dx))),
            -1.32,
            1.32,
          );
          targetPitch = targetPitch * 0.55 + rawPitch * 0.45;
          wheelVel = wheelVel * 0.5 + clamp(dist * 0.055, 0, 0.9);

          if (!butterfly && !isAction && dist >= 2 && speed > 0.1) {
            const pt = getRearTrackPoint(x, y, flipX, pitchRad);
            const last = trailPoints[trailPoints.length - 1];
            const breakBefore =
              !!last && Math.hypot(pt.x - last.x, pt.y - last.y) > 38;
            trailPoints.push({ x: pt.x, y: pt.y, t: now, breakBefore });
            if (trailPoints.length > 36) {
              trailPoints.shift();
            }
          }
        }
      } else {
        document.body.classList.add(styles.rolling);
      }

      if (event.type === "pointerdown" && event.button === 0) {
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI * 2 * i) / 6 + (Math.random() - 0.5) * 0.4;
          const vel = 55 + Math.random() * 55;
          sparkles.push({
            x: x + 2,
            y: y + 2,
            vx: Math.cos(ang) * vel,
            vy: Math.sin(ang) * vel,
            born: now,
            size: 2.2 + Math.random() * 1.4,
          });
        }
      }

      previous = { x, y, time: now };
      lastMoveTime = now;
      ensureRunning();
    }

    function leave(event: PointerEvent) {
      if (!event.relatedTarget) hide();
    }

    function visibilityChange() {
      if (document.hidden) hide();
    }

    resize();
    const controller = new AbortController();
    const options = { signal: controller.signal, capture: true };
    for (const type of [
      "pointermove",
      "pointerover",
      "pointerdown",
      "pointerup",
    ] as const) {
      document.addEventListener(type, move, options);
    }
    document.addEventListener("pointerout", leave, options);
    document.addEventListener("pointercancel", hide, options);
    document.addEventListener("dragstart", hide, options);
    document.addEventListener("visibilitychange", visibilityChange, {
      signal: controller.signal,
    });
    window.addEventListener("scroll", refreshTarget, {
      passive: true,
      signal: controller.signal,
    });
    window.addEventListener("blur", hide, { signal: controller.signal });
    window.addEventListener("resize", resize, { signal: controller.signal });
    enabled.addEventListener("change", hide, options);

    return () => {
      controller.abort();
      hide();
    };
  }, []);

  return (
    <>
      <canvas ref={canvasRef} aria-hidden="true" className={styles.canvas} />
      <div ref={cursorRef} aria-hidden="true" className={styles.cursor}>
        <svg viewBox="0 0 48 48" width="48" height="48">
          <defs>
            <linearGradient id="wc-boot-grad" x1="0" y1="0" x2="0.4" y2="1">
              <stop offset="0%" stopColor="#fffef6" />
              <stop offset="100%" stopColor="#ece8d5" />
            </linearGradient>
            <linearGradient id="wc-wheel-grad" x1="0" y1="0" x2="0.7" y2="1">
              <stop offset="0%" stopColor="#ffdb4e" />
              <stop offset="55%" stopColor="#ff922d" />
              <stop offset="100%" stopColor="#fa4915" />
            </linearGradient>
          </defs>
          <path
            className={styles.tip}
            d="M1.5 1.5 L11.5 4.8 L4.8 11.5 Z"
            fill="#062e24"
            stroke="#f8f7ed"
            strokeWidth="1.9"
            strokeLinejoin="round"
          />
          <g transform="translate(24 24)">
            <g ref={bootRef} className={styles.boot}>
              {/* Sculpted high-top athletic boot */}
              <path
                d="M-9.5 -10.5 Q-6 -11.5 -2.5 -10 L-0.5 -2.8 Q3.5 -1.8 9.2 0.2 Q11.5 1.2 10.5 3.5 L-10.5 3.5 Q-11.2 1.2 -9.8 -2.2 Z"
                fill="url(#wc-boot-grad)"
                stroke="#062e24"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              {/* Emerald racing stripe */}
              <path
                d="M-9.6 0.6 Q-2 0.6 3.5 -1.5 L6.2 -0.6 Q-0.8 2.2 -10 2.2 Z"
                fill="#09654d"
              />
              {/* Gold heel/ankle accent */}
              <path
                d="M-9.6 -9.4 L-4.4 -9.2 L-5.2 -7.2 L-9.8 -7.4 Z"
                fill="#ffbd18"
              />
              {/* 3 crisp diagonal lace ticks */}
              <path
                d="M-3.5 -7.5 L-1.2 -6.8 M-2.6 -5.3 L-0.3 -4.6 M-1.6 -3.2 L0.8 -2.5"
                stroke="#062e24"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              {/* Coral toe stop */}
              <path
                d="M9.6 4.4 L11.8 5.2 Q12.3 6.2 11.2 6.8 L9.2 6.2 Z"
                fill="#fa4915"
                stroke="#062e24"
                strokeWidth="1.1"
                strokeLinejoin="round"
              />
              {/* Sculpted emerald sole plate & trucks */}
              <path d="M-10.6 3.4 H10.2 L9.4 5.4 H-9.8 Z" fill="#062e24" />
              <path
                d="M-9.6 3.6 H9.2"
                stroke="#f8f7ed"
                strokeWidth="0.7"
                opacity="0.7"
              />
              <path
                d="M-7.8 5.2 L-6.5 6.8 L-5.2 5.2 M4.2 5.2 L5.5 6.8 L6.8 5.2"
                stroke="#062e24"
                strokeWidth="1.3"
                fill="none"
                strokeLinejoin="round"
              />
              {/* Rear wheel */}
              <circle
                cx="-6.5"
                cy="6.8"
                r="3.8"
                fill="url(#wc-wheel-grad)"
                stroke="#062e24"
                strokeWidth="1.3"
              />
              <circle cx="-6.5" cy="6.8" r="2.0" fill="#062e24" />
              <g ref={wheelARef} className={styles.wheelA}>
                <path
                  d="M-6.5 5.1 V8.5 M-8.2 6.8 H-4.8"
                  stroke="#f8f7ed"
                  strokeWidth="0.85"
                  strokeLinecap="round"
                />
              </g>
              <circle cx="-6.5" cy="6.8" r="0.85" fill="#ffdb4e" />
              {/* Front wheel */}
              <circle
                cx="5.5"
                cy="6.8"
                r="3.8"
                fill="url(#wc-wheel-grad)"
                stroke="#062e24"
                strokeWidth="1.3"
              />
              <circle cx="5.5" cy="6.8" r="2.0" fill="#062e24" />
              <g ref={wheelBRef} className={styles.wheelB}>
                <path
                  d="M5.5 5.1 V8.5 M3.8 6.8 H7.2"
                  stroke="#f8f7ed"
                  strokeWidth="0.85"
                  strokeLinecap="round"
                />
              </g>
              <circle cx="5.5" cy="6.8" r="0.85" fill="#ffdb4e" />
            </g>
          </g>
          <g
            className={styles.butterfly}
            transform="translate(25 25) rotate(-24)"
          >
            <Butterfly />
          </g>
        </svg>
      </div>
    </>
  );
}
