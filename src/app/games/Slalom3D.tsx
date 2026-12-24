"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import * as THREE from "three";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BookOpen,
  Heart,
  Magnet,
  Play,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import { buildSkater } from "@/components/skating/model";
import { weave } from "@/components/skating/movement";
import { shadowMap } from "@/components/skating/rink";
import { arcadeAudio } from "./audio";
import { submitLeaderboardScore } from "./leaderboard";
import { makeFinishGantry, makeFloodlightTower } from "./slalom/props";
import { computeGrade, recordRun } from "./storage";
import {
  getGameMeta,
  type Achievement,
  type BadgeId,
  type Difficulty,
  type RunSummary,
} from "./types";
import {
  ArcadeTapButton,
  ArcadeTopBar,
  DifficultyPills,
  FinishOverlay,
  GameGuideModal,
  LiveMedalBar,
  ModePills,
  PauseButton,
  PauseOverlay,
  useReducedMotion,
} from "./ui/ArcadeShell";
import { useFullStage } from "./ui/fullStage";

type SlotItem = "cone" | "star" | "hurdle" | "magnet" | "turbo" | "shield" | "empty";

interface RowData {
  id: number;
  z: number; // spawns at +SPAWN_Z, approaches 0
  slots: [SlotItem, SlotItem, SlotItem];
  starLane: number;
  resolved: boolean;
  grazed: boolean;
  isFinish?: boolean;
  group: THREE.Group;
  slotMeshes: (THREE.Object3D | null)[];
}

interface FlyingCone {
  mesh: THREE.Object3D;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  rz: number;
  life: number;
}

interface PopBadge {
  id: number;
  text: string;
  color: string;
  xPct: number;
  yPct: number;
  life: number;
}

const LANES = [2.05, 0, -2.05]; // +X is screen-left when chase camera looks down +Z
const SPAWN_Z = 42;
const PASS_Z = -3.8;
const ROW_SPACING = 7.6;

const ZONES = [
  {
    name: "Morning Court",
    sky: 0x0f3b3b,
    fog: 0x164e4d,
    floor: 0x1d3b38,
    curb: 0x2dd4bf,
    key: 0xffe4c4,
    rim: 0x38bdf8,
  },
  {
    name: "Sunset Promenade",
    sky: 0x3e1928,
    fog: 0x6b2833,
    floor: 0x2f1e29,
    curb: 0xfb923c,
    key: 0xffb36b,
    rim: 0xf43f5e,
  },
  {
    name: "Shivaji Park Night",
    sky: 0x09162b,
    fog: 0x0f2744,
    floor: 0x0e2135,
    curb: 0x38bdf8,
    key: 0xe0f2fe,
    rim: 0x22d3ee,
  },
  {
    name: "Nationals Finals",
    sky: 0x1b1033,
    fog: 0x2c1652,
    floor: 0x1d1636,
    curb: 0xffbd18,
    key: 0xffefc2,
    rim: 0xa78bfa,
  },
];

const DIFF_CONFIG: Record<
  Difficulty,
  { baseSpeed: number; speedGain: number; hearts: number; mult: number }
> = {
  rookie: { baseSpeed: 13.5, speedGain: 0.45, hearts: 3, mult: 1 },
  club: { baseSpeed: 16.5, speedGain: 0.65, hearts: 3, mult: 1.2 },
  national: { baseSpeed: 19.5, speedGain: 0.85, hearts: 2, mult: 1.45 },
};

function makePalmTree(): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshPhongMaterial({ color: 0x4b3621, shininess: 8 });
  const leafMat = new THREE.MeshPhongMaterial({
    color: 0x1f6f54,
    emissive: 0x09241b,
    shininess: 18,
    side: THREE.DoubleSide,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 4.4, 7), trunkMat);
  trunk.position.y = 2.2;
  g.add(trunk);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.32, 2.2, 5), leafMat);
    frond.position.set(Math.cos(angle) * 0.82, 4.2, Math.sin(angle) * 0.82);
    frond.rotation.z = -Math.PI * 0.42 * Math.cos(angle);
    frond.rotation.x = Math.PI * 0.42 * Math.sin(angle);
    g.add(frond);
  }
  return g;
}

function makeSlalomCone(): THREE.Group {
  const g = new THREE.Group();
  const orange = new THREE.MeshPhongMaterial({
    color: 0xff5a1f,
    emissive: 0x5c1800,
    shininess: 30,
  });
  const white = new THREE.MeshPhongMaterial({ color: 0xfff7ed, shininess: 40 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.72), orange);
  base.position.y = 0.04;
  base.castShadow = true;
  g.add(base);
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.82, 16), orange);
  body.position.y = 0.46;
  body.castShadow = true;
  g.add(body);
  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.21, 0.14, 16),
    white,
  );
  stripe.position.y = 0.42;
  g.add(stripe);
  return g;
}

function makeHurdle(): THREE.Group {
  const g = new THREE.Group();
  const postMat = new THREE.MeshPhongMaterial({ color: 0xf1f5f9, shininess: 40 });
  const barMat = new THREE.MeshPhongMaterial({
    color: 0xf43f5e,
    emissive: 0x6b0f22,
    shininess: 32,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  for (const sx of [-0.68, 0.68]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.78, 8), postMat);
    leg.position.set(sx, 0.39, 0);
    leg.castShadow = true;
    g.add(leg);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.18, 0.14), barMat);
  bar.position.y = 0.72;
  bar.castShadow = true;
  g.add(bar);
  const strip = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.05, 0.17), glowMat);
  strip.position.y = 0.84;
  g.add(strip);
  return g;
}

function makeStar(): THREE.Mesh {
  const mat = new THREE.MeshPhongMaterial({
    color: 0xffbd18,
    emissive: 0x7c4d00,
    specular: 0xffffff,
    shininess: 90,
  });
  const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), mat);
  mesh.position.y = 0.82;
  mesh.castShadow = true;
  return mesh;
}

function makePowerOrb(kind: "magnet" | "turbo" | "shield"): THREE.Group {
  const color =
    kind === "magnet" ? 0xa78bfa : kind === "turbo" ? 0xffbd18 : 0x38bdf8;
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.36, 1),
    new THREE.MeshPhongMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.45,
      shininess: 80,
    }),
  );
  core.position.y = 0.86;
  g.add(core);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.5, 0.055, 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
  );
  ring.position.y = 0.86;
  ring.rotation.x = Math.PI * 0.35;
  g.add(ring);
  return g;
}

export default function Slalom3D({
  onBadgesUnlocked,
}: {
  onBadgesUnlocked: (badges: Achievement[]) => void;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialModeParam = searchParams.get("mode");
  const initialDiffParam = searchParams.get("difficulty");
  const initialMode: 0 | 1 = initialModeParam === "1" ? 1 : 0;
  const initialDiff: Difficulty =
    initialDiffParam === "rookie" ||
    initialDiffParam === "club" ||
    initialDiffParam === "national"
      ? initialDiffParam
      : "club";

  const meta = getGameMeta("1");
  const mountRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = useReducedMotion();

  const [mode, setMode] = useState<0 | 1>(initialMode);
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDiff);
  const [phase, setPhase] = useState<"idle" | "go" | "paused" | "done">("idle");
  useFullStage(phase !== "idle");
  const [helpOpen, setHelpOpen] = useState(false);
  const helpOpenRef = useRef(false);
  useEffect(() => {
    helpOpenRef.current = helpOpen;
  }, [helpOpen]);

  const [hud, setHud] = useState({
    score: 0,
    gate: 0,
    totalGates: 20,
    hearts: 3,
    streak: 0,
    stars: 0,
    airTricks: 0,
    edgeGrazes: 0,
    zoneName: ZONES[0].name,
    magnetSec: 0,
    turboSec: 0,
    hasShield: false,
    flowLabel: "Ready to carve",
  });
  const [pops, setPops] = useState<PopBadge[]>([]);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const touchStartRef = useRef<{ x: number; y: number; handled: boolean } | null>(null);
  const popSeqRef = useRef(1);

  const stateRef = useRef({
    mode: initialMode,
    difficulty: initialDiff,
    phase: "idle" as "idle" | "go" | "paused" | "done",
    score: 0,
    gateCount: 0,
    spawnedCount: 0,
    totalGates: 20,
    hearts: 3,
    streak: 0,
    maxStreak: 0,
    stars: 0,
    airTricks: 0,
    edgeGrazes: 0,
    // Player 3D physics
    lane: 1,
    x: 0,
    y: 0,
    vy: 0,
    jumping: false,
    jumpSpin: 0,
    bankAngle: 0,
    speed: 16.5,
    animClock: 0,
    // Powerups
    magnetTimer: 0,
    turboTimer: 0,
    shield: false,
    invulnTimer: 0,
    shake: 0,
    zoneIdx: 0,
    // Reset signal for Three.js loop
    needsWorldReset: false,
    lastSpawnZ: 0,
    nextRowId: 1,
  });

  const addPop = useCallback((text: string, color: string, xPct = 50, yPct = 42) => {
    const id = popSeqRef.current++;
    setPops((prev) => [...prev.slice(-4), { id, text, color, xPct, yPct, life: 0.9 }]);
  }, []);

  useEffect(() => {
    if (pops.length === 0) return;
    const t = window.setInterval(() => {
      setPops((prev) =>
        prev
          .map((p) => ({ ...p, life: p.life - 0.1, yPct: p.yPct - 1.8 }))
          .filter((p) => p.life > 0),
      );
    }, 80);
    return () => window.clearInterval(t);
  }, [pops.length]);

  useEffect(() => {
    if (stateRef.current.phase === "idle") {
      stateRef.current.mode = mode;
      stateRef.current.difficulty = difficulty;
    }
  }, [difficulty, mode]);

  const syncHud = useCallback(() => {
    const s = stateRef.current;
    setHud({
      score: Math.round(s.score),
      gate: s.gateCount,
      totalGates: s.totalGates,
      hearts: s.hearts,
      streak: s.streak,
      stars: s.stars,
      airTricks: s.airTricks,
      edgeGrazes: s.edgeGrazes,
      zoneName: ZONES[s.zoneIdx]?.name ?? ZONES[0].name,
      magnetSec: Math.ceil(s.magnetTimer),
      turboSec: Math.ceil(s.turboTimer),
      hasShield: s.shield,
      flowLabel:
        s.turboTimer > 0
          ? "TURBO SMASH!"
          : s.streak >= 10
            ? "3.0× ON FIRE!"
            : s.streak >= 6
              ? "2.2× FLOW!"
              : s.streak >= 3
                ? "1.5× RHYTHM"
                : "Carve through stars",
    });
  }, []);

  const finishRun = useCallback(
    (cleared: boolean) => {
      const s = stateRef.current;
      s.phase = "done";
      setPhase("done");
      const bonus = cleared && s.mode === 0 ? s.hearts * 150 : 0;
      const finalScore = Math.round(s.score + bonus);
      const extraBadges: BadgeId[] = [];
      if (s.maxStreak >= 12) extraBadges.push("cone_whisperer");
      if (s.airTricks >= 3) extraBadges.push("air_time");
      if (s.edgeGrazes >= 5) extraBadges.push("edge_grazer");

      const {
        isNewBest,
        newBadges,
        finalMedal,
        completedGoals,
        xpEarned,
        nextMedalTarget,
      } = recordRun("1", {
        score: finalScore,
        maxStreak: s.maxStreak,
        extraBadges,
        telemetry: {
          mode: s.mode,
          difficulty: s.difficulty,
          airTricks: s.airTricks,
          edgeGrazes: s.edgeGrazes,
          gatesCleared: s.gateCount,
        },
      });
      if (newBadges.length > 0) onBadgesUnlocked(newBadges);
      arcadeAudio.playVictory(finalMedal);

      const board = submitLeaderboardScore({
        gameId: "1",
        score: finalScore,
        medal: finalMedal,
        difficulty: s.difficulty,
        modeLabel: meta.modes[s.mode],
        maxStreak: s.maxStreak,
      });

      setSummary({
        score: finalScore,
        medal: finalMedal,
        grade: computeGrade(finalMedal, finalScore, meta.thresholds.bronze),
        isNewBest,
        newBadges,
        headline: cleared
          ? "3D Finish Gantry Cleared!"
          : s.mode === 1
            ? "Night Court Session Complete"
            : "Good Slalom Practice",
        stats: [
          {
            label: "Gates",
            value: s.mode === 0 ? `${s.gateCount}/${s.totalGates}` : String(s.gateCount),
          },
          { label: "Stars", value: String(s.stars) },
          { label: "Edge Grazes", value: String(s.edgeGrazes) },
          { label: "Air Tricks", value: String(s.airTricks) },
        ],
        entryId: board.entry.id,
        rank: board.rank,
        beatName: board.beatName,
        playerName: board.entry.playerName,
        completedGoals,
        xpEarned,
        nextMedalTarget,
      });
    },
    [meta, onBadgesUnlocked],
  );

  const startGame = useCallback(() => {
    const cfg = DIFF_CONFIG[difficulty];
    const s = stateRef.current;
    s.mode = mode;
    s.difficulty = difficulty;
    s.phase = "go";
    s.score = 0;
    s.gateCount = 0;
    s.spawnedCount = 0;
    s.hearts = cfg.hearts;
    s.streak = 0;
    s.maxStreak = 0;
    s.stars = 0;
    s.airTricks = 0;
    s.edgeGrazes = 0;
    s.lane = 1;
    s.x = 0;
    s.y = 0;
    s.vy = 0;
    s.jumping = false;
    s.jumpSpin = 0;
    s.bankAngle = 0;
    s.speed = cfg.baseSpeed;
    s.magnetTimer = 0;
    s.turboTimer = 0;
    s.shield = false;
    s.invulnTimer = 0;
    s.shake = 0;
    s.zoneIdx = 0;
    s.needsWorldReset = true;

    setPops([]);
    setSummary(null);
    setPhase("go");
    syncHud();
    (document.activeElement as HTMLElement | null)?.blur?.();
    arcadeAudio.playCountdown(true);
  }, [difficulty, mode, syncHud]);

  const pauseGame = useCallback(() => {
    const s = stateRef.current;
    if (s.phase === "go") {
      s.phase = "paused";
      setPhase("paused");
    }
  }, []);

  const resumeGame = useCallback(() => {
    if (helpOpenRef.current) return;
    const s = stateRef.current;
    if (s.phase === "paused") {
      s.phase = "go";
      setPhase("go");
    }
  }, []);

  const quitRun = useCallback(() => {
    stateRef.current.phase = "idle";
    setPhase("idle");
  }, []);

  const togglePause = useCallback(() => {
    if (stateRef.current.phase === "paused") resumeGame();
    else pauseGame();
  }, [pauseGame, resumeGame]);

  const toggleHelp = useCallback(() => {
    setHelpOpen((prev) => {
      const next = !prev;
      if (next) pauseGame();
      return next;
    });
  }, [pauseGame]);

  const shiftLane = useCallback((dir: -1 | 1) => {
    const s = stateRef.current;
    if (s.phase !== "go") return;
    const next = Math.max(0, Math.min(2, s.lane + dir));
    if (next !== s.lane) {
      s.lane = next;
      arcadeAudio.playCarve(dir);
    }
  }, []);

  const triggerJump = useCallback(() => {
    const s = stateRef.current;
    if (s.phase !== "go" || s.jumping) return;
    s.jumping = true;
    s.vy = 9.4;
    s.jumpSpin = 0;
    arcadeAudio.playJump();
  }, []);

  // Keyboard bindings (prevent page scrolling on Space & Arrow keys!)
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const activeTag = document.activeElement?.tagName;
      if (
        activeTag === "INPUT" ||
        activeTag === "TEXTAREA" ||
        activeTag === "SELECT"
      ) return;

      const isSpace =
        e.code === "Space" ||
        e.key === " " ||
        e.key === "Space" ||
        e.key === "Spacebar";
      const isArrow = e.key.startsWith("Arrow");

      if ((isSpace || isArrow) && stateRef.current.phase === "go") {
        e.preventDefault();
      }

      const key = e.key.toLowerCase();

      if (key === "h" || e.key === "?") {
        e.preventDefault();
        toggleHelp();
        return;
      }
      if (helpOpenRef.current) return;

      if (key === "p" || e.key === "Escape") {
        if (stateRef.current.phase === "go" || stateRef.current.phase === "paused") {
          e.preventDefault();
          togglePause();
        }
        return;
      }
      if (key === "r" && stateRef.current.phase === "paused") {
        e.preventDefault();
        startGame();
        return;
      }
      if (
        (isSpace || e.key === "Enter") &&
        stateRef.current.phase === "idle" &&
        activeTag !== "BUTTON" &&
        activeTag !== "A"
      ) {
        e.preventDefault();
        startGame();
        return;
      }
      if (stateRef.current.phase !== "go") return;

      if (e.key === "ArrowLeft" || key === "a") {
        e.preventDefault();
        shiftLane(-1);
      } else if (e.key === "ArrowRight" || key === "d") {
        e.preventDefault();
        shiftLane(1);
      } else if (isSpace || e.key === "ArrowUp" || key === "w") {
        e.preventDefault();
        triggerJump();
      }
    }

    function onVisibility() {
      if (document.hidden) pauseGame();
    }

    window.addEventListener("keydown", onKeyDown, { capture: true });
    window.addEventListener("blur", pauseGame);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("keydown", onKeyDown, { capture: true });
      window.removeEventListener("blur", pauseGame);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pauseGame, shiftLane, startGame, toggleHelp, togglePause, triggerJump]);

  // Three.js 3D World Setup & 60fps Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    container.appendChild(renderer.domElement);
    renderer.domElement.className = "slalom3dCanvas";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(ZONES[0].sky);
    scene.fog = new THREE.FogExp2(ZONES[0].fog, 0.022);

    const camera = new THREE.PerspectiveCamera(56, 16 / 9, 0.2, 95);
    camera.position.set(0, 3.05, -6.2);
    camera.lookAt(0, 1.0, 10);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xbde9ff, 0x3b2c2a, 1.15);
    const keyLight = new THREE.DirectionalLight(ZONES[0].key, 2.2);
    keyLight.position.set(6, 11, -3);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    Object.assign(keyLight.shadow.camera, {
      left: -8,
      right: 8,
      top: 10,
      bottom: -8,
      near: 1,
      far: 32,
    });
    const rimLight = new THREE.DirectionalLight(ZONES[0].rim, 1.8);
    rimLight.position.set(-5, 4, 12);
    scene.add(hemi, keyLight, rimLight);

    // Rink floor
    const floorMat = new THREE.MeshPhongMaterial({
      color: ZONES[0].floor,
      shininess: 35,
      specular: 0x334155,
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 90), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, 28);
    floor.receiveShadow = true;
    scene.add(floor);

    // Outer Shivaji Park grass/parkland apron
    const parkFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 100),
      new THREE.MeshBasicMaterial({ color: 0x0b1f1c }),
    );
    parkFloor.rotation.x = -Math.PI / 2;
    parkFloor.position.set(0, -0.04, 28);
    scene.add(parkFloor);

    // Glowing side curbs
    const curbMat = new THREE.MeshBasicMaterial({ color: ZONES[0].curb });
    for (const sx of [-3.45, 3.45]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 90), curbMat);
      curb.position.set(sx, 0.07, 28);
      scene.add(curb);
    }

    // Dashed lane dividers (scrolling)
    const dashGroup = new THREE.Group();
    const dashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
    });
    const dashes: THREE.Mesh[] = [];
    for (let i = 0; i < 20; i++) {
      for (const lx of [-1.02, 1.02]) {
        const d = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.6), dashMat);
        d.rotation.x = -Math.PI / 2;
        d.position.set(lx, 0.01, -4 + i * 3.8);
        dashGroup.add(d);
        dashes.push(d);
      }
    }
    scene.add(dashGroup);

    // Scrolling Shivaji Park palms & floodlight towers
    const scenery: THREE.Group[] = [];
    for (let i = 0; i < 10; i++) {
      for (const side of [-1, 1]) {
        const prop = i % 3 === 0 ? makeFloodlightTower() : makePalmTree();
        prop.position.set(side * (5.2 + (i % 2) * 1.4), 0, i * 6.5 - 4);
        prop.rotation.y = (i * 1.3 + side) % (Math.PI * 2);
        scene.add(prop);
        scenery.push(prop);
      }
    }

    // 3D Skater (reuse IARSA's real articulated skater rig!)
    const skater = buildSkater(false);
    skater.root.scale.setScalar(1.22);
    scene.add(skater.root);

    // Contact shadow blob
    const contactTex = shadowMap();
    const skaterShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.3),
      new THREE.MeshBasicMaterial({
        map: contactTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    skaterShadow.rotation.x = -Math.PI / 2;
    skaterShadow.position.y = 0.02;
    scene.add(skaterShadow);

    // Shield bubble around skater
    const shieldBubble = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        wireframe: true,
      }),
    );
    shieldBubble.position.y = 1.05;
    shieldBubble.visible = false;
    skater.root.add(shieldBubble);

    // Glowing path ribbon linking upcoming stars
    const ribbonLineMat = new THREE.LineBasicMaterial({
      color: 0x2dd4bf,
      transparent: true,
      opacity: 0.55,
    });
    const ribbonGeo = new THREE.BufferGeometry();
    const ribbonLine = new THREE.Line(ribbonGeo, ribbonLineMat);
    scene.add(ribbonLine);

    // Pooled dynamic rows & flying cones
    const rows: RowData[] = [];
    const flyingCones: FlyingCone[] = [];
    const worldGroup = new THREE.Group();
    scene.add(worldGroup);

    const clearRows = () => {
      for (const r of rows) worldGroup.remove(r.group);
      rows.length = 0;
      for (const fc of flyingCones) worldGroup.remove(fc.mesh);
      flyingCones.length = 0;
    };

    const spawnRow = (z: number, isFinish = false) => {
      const s = stateRef.current;
      const g = new THREE.Group();
      g.position.z = z;
      const slots: [SlotItem, SlotItem, SlotItem] = ["empty", "empty", "empty"];
      const slotMeshes: (THREE.Object3D | null)[] = [null, null, null];
      let starLane = 1;

      if (isFinish) {
        g.add(makeFinishGantry());
      } else {
        starLane = Math.floor(Math.random() * 3);
        const allowHurdle = s.spawnedCount >= 2 && Math.random() < 0.34;
        slots[starLane] = allowHurdle ? "hurdle" : "star";

        const otherLanes = [0, 1, 2].filter((l) => l !== starLane);
        const coneCount =
          s.spawnedCount < 2
            ? 1
            : Math.random() < Math.min(0.62, 0.25 + s.spawnedCount * 0.02)
              ? 2
              : 1;
        for (let i = 0; i < coneCount; i++) {
          slots[otherLanes[i]] = "cone";
        }

        // Occasional power-up orb in an empty slot
        const emptyIdx = slots.findIndex((it) => it === "empty");
        if (emptyIdx !== -1 && s.spawnedCount >= 3 && Math.random() < 0.26) {
          const r = Math.random();
          slots[emptyIdx] = r < 0.36 ? "magnet" : r < 0.72 ? "turbo" : "shield";
        }

        slots.forEach((item, laneIdx) => {
          if (item === "empty") return;
          let obj: THREE.Object3D | null = null;
          if (item === "cone") obj = makeSlalomCone();
          else if (item === "hurdle") obj = makeHurdle();
          else if (item === "star") obj = makeStar();
          else obj = makePowerOrb(item);

          obj.position.x = LANES[laneIdx];
          g.add(obj);
          slotMeshes[laneIdx] = obj;
        });
      }

      worldGroup.add(g);
      rows.push({
        id: s.nextRowId++,
        z,
        slots,
        starLane,
        resolved: false,
        grazed: false,
        isFinish,
        group: g,
        slotMeshes,
      });
    };

    const seedWorld = () => {
      clearRows();
      const s = stateRef.current;
      s.spawnedCount = 0;
      for (let i = 1; i <= 5; i++) {
        s.spawnedCount += 1;
        spawnRow(10 + i * ROW_SPACING, false);
      }
      s.lastSpawnZ = 10 + 5 * ROW_SPACING;
    };

    seedWorld();

    let prevW = 0;
    let prevH = 0;
    const resize = () => {
      const w = Math.max(1, Math.min(2048, Math.round(container.clientWidth || 800)));
      const h = Math.max(1, Math.min(1200, Math.round(container.clientHeight || 420)));
      if (w === prevW && h === prevH) return;
      prevW = w;
      prevH = h;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const tmpSky = new THREE.Color();
    const tmpFog = new THREE.Color();
    const tmpFloor = new THREE.Color();
    const tmpCurb = new THREE.Color();
    const tmpKey = new THREE.Color();
    const tmpRim = new THREE.Color();

    let raf = 0;
    let lastTime = performance.now();
    let hudAcc = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = stateRef.current;
      const cfg = DIFF_CONFIG[s.difficulty];

      if (s.needsWorldReset) {
        s.needsWorldReset = false;
        seedWorld();
      }

      // Compute active speed
      const speedMul = s.turboTimer > 0 ? 1.48 : 1;
      const targetSpeed = (cfg.baseSpeed + Math.min(12, s.gateCount * cfg.speedGain)) * speedMul;
      const moveSpeed = s.phase === "go" ? targetSpeed : s.phase === "idle" ? 6.5 : 0;
      s.speed += (moveSpeed - s.speed) * Math.min(1, dt * 6);

      // Smooth spring steering & banking
      const targetX = LANES[s.lane];
      const dx = targetX - s.x;
      s.x += dx * Math.min(1, dt * 13);
      s.bankAngle += (THREE.MathUtils.clamp(-dx * 0.24, -0.34, 0.34) - s.bankAngle) * Math.min(1, dt * 10);

      // Jump physics
      if (s.jumping) {
        s.y += s.vy * dt;
        s.vy -= 26 * dt;
        s.jumpSpin += dt * Math.PI * 2.8;
        if (s.y <= 0) {
          s.y = 0;
          s.vy = 0;
          s.jumping = false;
          s.jumpSpin = 0;
        }
      }

      // Update skater pose with existing articulated rig!
      s.animClock += dt * (s.speed * 0.036);
      weave(skater, s.animClock % 1);
      skater.root.position.set(s.x, s.y, 0);
      skater.root.rotation.set(0, s.jumping ? s.jumpSpin : 0, s.bankAngle);
      skaterShadow.position.set(s.x, 0.02, 0);
      const shScale = Math.max(0.45, 1 - s.y * 0.25);
      skaterShadow.scale.set(shScale, shScale, 1);

      // Shield bubble visual
      shieldBubble.visible = s.shield;
      if (s.shield) {
        shieldBubble.rotation.y += dt * 1.6;
        shieldBubble.rotation.x += dt * 0.8;
      }

      // Invulnerability blink
      if (s.invulnTimer > 0) {
        s.invulnTimer = Math.max(0, s.invulnTimer - dt);
        skater.root.visible = Math.floor(now / 80) % 2 === 0;
      } else {
        skater.root.visible = true;
      }

      // Scroll dashes & Shivaji Park scenery
      const dz = s.speed * dt;
      for (const d of dashes) {
        d.position.z -= dz;
        if (d.position.z < -6) d.position.z += 76;
      }
      for (const prop of scenery) {
        prop.position.z -= dz;
        if (prop.position.z < -8) prop.position.z += 65;
      }

      // Active gameplay updates
      if (s.phase === "go") {
        if (s.magnetTimer > 0) s.magnetTimer = Math.max(0, s.magnetTimer - dt);
        if (s.turboTimer > 0) s.turboTimer = Math.max(0, s.turboTimer - dt);
        if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 2.4);

        s.zoneIdx = Math.min(ZONES.length - 1, Math.floor(s.gateCount / 7));

        // Update rows & collisions
        for (const r of rows) {
          r.z -= dz;
          r.group.position.z = r.z;

          // Spin pickups
          r.slots.forEach((it, idx) => {
            const obj = r.slotMeshes[idx];
            if (!obj) return;
            if (it === "star" || it === "magnet" || it === "turbo" || it === "shield") {
              obj.rotation.y += dt * 2.8;
              // Magnet pulls stars into player lane!
              if (it === "star" && s.magnetTimer > 0 && r.z < 11 && r.z > -0.5) {
                obj.position.x += (s.x - obj.position.x) * Math.min(1, dt * 11);
              }
            }
          });

          // Edge Graze near-miss detection right as row passes player
          if (!r.isFinish && !r.grazed && r.z < 1.1 && r.z > -0.7 && !s.jumping) {
            const adjacentCone = r.slots.some(
              (it, idx) => it === "cone" && Math.abs(idx - s.lane) === 1,
            );
            const playerLaneSafe = r.slots[s.lane] !== "cone" && r.slots[s.lane] !== "hurdle";
            if (adjacentCone && playerLaneSafe) {
              r.grazed = true;
              s.edgeGrazes += 1;
              const grazePts = Math.round(75 * cfg.mult);
              s.score += grazePts;
              arcadeAudio.playEdgeGraze();
              addPop(`EDGE GRAZE +${grazePts}`, "#22d3ee", 50 - (s.x / 4) * 18, 38);
            }
          }

          // Primary lane collision at z ≈ 0
          if (!r.resolved && r.z <= 0.65 && r.z >= -0.7) {
            if (r.isFinish) {
              r.resolved = true;
              finishRun(true);
              break;
            }
            const item = r.slots[s.lane];
            const mesh = r.slotMeshes[s.lane];
            const flowMult =
              s.streak >= 10 ? 3.0 : s.streak >= 6 ? 2.2 : s.streak >= 3 ? 1.5 : 1.0;

            if (item === "star") {
              r.resolved = true;
              if (mesh) mesh.visible = false;
              s.stars += 1;
              s.streak += 1;
              s.maxStreak = Math.max(s.maxStreak, s.streak);
              const pts = Math.round(120 * flowMult * cfg.mult);
              s.score += pts;
              arcadeAudio.playStar(s.streak);
              addPop(`★ +${pts}`, "#ffbd18", 50 - (s.x / 4) * 18, 34);
              s.gateCount += 1;
            } else if (item === "magnet" || item === "turbo" || item === "shield") {
              r.resolved = true;
              if (mesh) mesh.visible = false;
              arcadeAudio.playPowerup();
              if (item === "magnet") {
                s.magnetTimer = 6.5;
                addPop("MAGNET!", "#c4b5fd", 50, 30);
              } else if (item === "turbo") {
                s.turboTimer = 4.2;
                addPop("TURBO!", "#ffbd18", 50, 30);
              } else {
                s.shield = true;
                addPop("SHIELD!", "#38bdf8", 50, 30);
              }
              s.gateCount += 1;
            } else if (item === "hurdle") {
              if (s.y >= 0.72) {
                r.resolved = true;
                s.airTricks += 1;
                s.streak += 1;
                s.maxStreak = Math.max(s.maxStreak, s.streak);
                const pts = Math.round(180 * flowMult * cfg.mult);
                s.score += pts;
                arcadeAudio.playStar(s.streak + 2);
                addPop(`AIR TRICK +${pts}!`, "#38bdf8", 50, 28);
                s.gateCount += 1;
              } else {
                r.resolved = true;
                s.gateCount += 1;
                if (s.turboTimer > 0) {
                  const pts = Math.round(160 * cfg.mult);
                  s.score += pts;
                  if (mesh) mesh.visible = false;
                  addPop(`SMASH +${pts}!`, "#ffbd18", 50, 34);
                  arcadeAudio.playStar(4);
                } else if (s.shield) {
                  s.shield = false;
                  s.invulnTimer = 1.0;
                  if (mesh) mesh.visible = false;
                  addPop("SHIELD SAVED!", "#38bdf8", 50, 34);
                  arcadeAudio.playPowerup();
                } else if (s.invulnTimer <= 0) {
                  s.hearts -= 1;
                  s.streak = 0;
                  s.invulnTimer = 1.25;
                  s.shake = reducedMotion ? 0 : 0.32;
                  arcadeAudio.playConeHit();
                  addPop("HURDLE HIT!", "#fb7185", 50, 34);
                  if (s.hearts <= 0) {
                    finishRun(false);
                    break;
                  }
                }
              }
            } else if (item === "cone") {
              if (s.y >= 0.78) {
                r.resolved = true;
                s.streak += 1;
                s.maxStreak = Math.max(s.maxStreak, s.streak);
                const pts = Math.round(110 * cfg.mult);
                s.score += pts;
                arcadeAudio.playStar(s.streak);
                addPop(`CONE HOP +${pts}`, "#5eead4", 50, 32);
                s.gateCount += 1;
              } else {
                r.resolved = true;
                s.gateCount += 1;
                // Launch cone flying in 3D space!
                if (mesh) {
                  r.group.remove(mesh);
                  mesh.position.set(LANES[s.lane], 0, r.z);
                  worldGroup.add(mesh);
                  flyingCones.push({
                    mesh,
                    vx: (s.lane === 1 ? (Math.random() > 0.5 ? 1 : -1) : s.lane - 1) * 5.5,
                    vy: 7.5,
                    vz: 8 + s.speed * 0.4,
                    rx: 7,
                    rz: 9,
                    life: 1.1,
                  });
                }
                if (s.turboTimer > 0) {
                  const pts = Math.round(160 * cfg.mult);
                  s.score += pts;
                  addPop(`TURBO SMASH +${pts}`, "#ffbd18", 50, 34);
                  arcadeAudio.playStar(5);
                } else if (s.shield) {
                  s.shield = false;
                  s.invulnTimer = 1.0;
                  addPop("SHIELD SAVED!", "#38bdf8", 50, 34);
                  arcadeAudio.playPowerup();
                } else if (s.invulnTimer <= 0) {
                  s.hearts -= 1;
                  s.streak = 0;
                  s.invulnTimer = 1.25;
                  s.shake = reducedMotion ? 0 : 0.35;
                  arcadeAudio.playConeHit();
                  addPop("CONE CLIP!", "#fb7185", 50, 34);
                  if (s.hearts <= 0) {
                    finishRun(false);
                    break;
                  }
                }
              }
            } else {
              // Empty lane clean pass
              r.resolved = true;
              s.gateCount += 1;
            }
            syncHud();
          }
        }

        // Remove passed rows & spawn new ones
        while (rows.length > 0 && rows[0].z < PASS_Z) {
          const old = rows.shift()!;
          worldGroup.remove(old.group);
        }
        const furthest = rows.reduce((m, r) => Math.max(m, r.z), 0);
        if (furthest < SPAWN_Z - ROW_SPACING) {
          if (s.mode === 0 && s.spawnedCount === s.totalGates) {
            s.spawnedCount += 1;
            spawnRow(furthest + ROW_SPACING, true);
          } else if (s.mode === 1 || s.spawnedCount < s.totalGates) {
            s.spawnedCount += 1;
            spawnRow(furthest + ROW_SPACING, false);
          }
        }
      } else if (s.phase === "idle") {
        // Gentle idle showcase scroll
        for (const r of rows) {
          r.z -= dz * 0.6;
          r.group.position.z = r.z;
          r.slots.forEach((it, idx) => {
            const obj = r.slotMeshes[idx];
            if (obj && (it === "star" || it === "magnet" || it === "turbo" || it === "shield")) {
              obj.rotation.y += dt * 1.8;
            }
          });
        }
        while (rows.length > 0 && rows[0].z < PASS_Z) {
          const old = rows.shift()!;
          worldGroup.remove(old.group);
        }
        const furthest = rows.reduce((m, r) => Math.max(m, r.z), 0);
        if (furthest < SPAWN_Z - ROW_SPACING) {
          s.spawnedCount += 1;
          spawnRow(furthest + ROW_SPACING, false);
        }
      }

      // Update flying knocked cones
      for (let i = flyingCones.length - 1; i >= 0; i--) {
        const fc = flyingCones[i];
        fc.mesh.position.x += fc.vx * dt;
        fc.mesh.position.y += fc.vy * dt;
        fc.mesh.position.z += fc.vz * dt;
        fc.vy -= 18 * dt;
        fc.mesh.rotation.x += fc.rx * dt;
        fc.mesh.rotation.z += fc.rz * dt;
        fc.life -= dt;
        if (fc.life <= 0) {
          worldGroup.remove(fc.mesh);
          flyingCones.splice(i, 1);
        }
      }

      // Update glowing path ribbon connecting upcoming stars/hurdles
      const pts: THREE.Vector3[] = [new THREE.Vector3(s.x, 0.08, 0.4)];
      for (const r of rows) {
        if (!r.isFinish && r.z > 0.6 && r.z < 36) {
          pts.push(new THREE.Vector3(LANES[r.starLane], 0.08, r.z));
        }
      }
      ribbonGeo.setFromPoints(pts);

      // Smoothly transition Shivaji Park zone colors
      const z = ZONES[s.zoneIdx] ?? ZONES[0];
      tmpSky.setHex(z.sky);
      tmpFog.setHex(z.fog);
      tmpFloor.setHex(z.floor);
      tmpCurb.setHex(z.curb);
      tmpKey.setHex(z.key);
      tmpRim.setHex(z.rim);
      (scene.background as THREE.Color).lerp(tmpSky, dt * 2.2);
      (scene.fog as THREE.FogExp2).color.lerp(tmpFog, dt * 2.2);
      floorMat.color.lerp(tmpFloor, dt * 2.2);
      curbMat.color.lerp(tmpCurb, dt * 2.2);
      keyLight.color.lerp(tmpKey, dt * 2.2);
      rimLight.color.lerp(tmpRim, dt * 2.2);

      // Chase camera with dynamic banking & Turbo FOV kick
      const targetFov = s.turboTimer > 0 ? 64 : 56;
      if (Math.abs(camera.fov - targetFov) > 0.1) {
        camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
        camera.updateProjectionMatrix();
      }
      const shakeX = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
      const shakeY = s.shake > 0 ? (Math.random() - 0.5) * s.shake * 0.6 : 0;
      camera.up.set(s.bankAngle * 0.1, 1, 0).normalize();
      camera.position.set(s.x * 0.52 + shakeX, 2.9 + shakeY, -6.2);
      camera.lookAt(s.x * 0.28, 1.25, 12);

      renderer.render(scene, camera);

      hudAcc += dt;
      if (hudAcc >= 0.25 && s.phase === "go") {
        hudAcc = 0;
        syncHud();
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      clearRows();
      const geos = new Set<THREE.BufferGeometry>();
      const mats = new Set<THREE.Material>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          geos.add(obj.geometry);
          if (Array.isArray(obj.material)) obj.material.forEach((m) => mats.add(m));
          else mats.add(obj.material);
        }
      });
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
      contactTex.dispose();
      keyLight.shadow.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [addPop, finishRun, reducedMotion, syncHud]);

  const controlsLocked = phase === "idle" || phase === "done";

  return (
    <div className="arcadeGameShell" data-native-cursor>
      <ArcadeTopBar
        gameId="1"
        helpOpen={helpOpen}
        onToggleHelp={toggleHelp}
        onOpenRanks={pauseGame}
      />

      <div className="arcadeSubHeader">
        <div>
          <span className="arcadeGameKicker" style={{ color: meta.accent }}>
            {meta.discipline}
          </span>
          <h1>{meta.title}</h1>
        </div>
        <div className="arcadeConfigRow">
          <ModePills
            modes={meta.modes}
            value={mode}
            disabled={!controlsLocked}
            onChange={(m) => {
              if (m === 0) return router.push("/games?play=1");
              setMode(m);
              stateRef.current.mode = m;
            }}
          />
          <DifficultyPills
            value={difficulty}
            disabled={!controlsLocked}
            onChange={(d) => {
              setDifficulty(d);
              stateRef.current.difficulty = d;
            }}
          />
        </div>
      </div>

      <GameGuideModal open={helpOpen} gameId="1" onClose={() => setHelpOpen(false)} />

      <div className={`arcadeStage${phase !== "idle" ? " isFull" : ""}`} style={{ borderColor: "#0ea5a033" }}>
        <div className="arcadeHudBar">
          <div className="arcadeHudChip">
            <small>Score</small>
            <strong>{hud.score.toLocaleString()}</strong>
          </div>
          <div className="arcadeHudChip">
            <small>Gate</small>
            <strong>
              {mode === 0 ? `${hud.gate} / ${hud.totalGates}` : hud.gate}
            </strong>
          </div>
          <div className="arcadeHudChip">
            <small>Streak</small>
            <strong className={hud.streak >= 6 ? "textAmber" : ""}>
              {hud.streak}×
            </strong>
          </div>
          <div className="arcadeHudChip" aria-label={`Hearts: ${hud.hearts}`}>
            <small>Hearts</small>
            <strong className="arcadeHearts">
              {Array.from({ length: DIFF_CONFIG[difficulty].hearts }).map((_, i) => (
                <Heart
                  key={i}
                  size={15}
                  fill={i < hud.hearts ? "#fb7185" : "transparent"}
                  color={i < hud.hearts ? "#fb7185" : "#475569"}
                />
              ))}
            </strong>
          </div>

          <div className="arcadeHudStatus">
            {hud.magnetSec > 0 && (
              <span className="arcadePowerBadge magnet">
                <Magnet size={13} /> {hud.magnetSec}s
              </span>
            )}
            {hud.turboSec > 0 && (
              <span className="arcadePowerBadge turbo">
                <Zap size={13} /> {hud.turboSec}s
              </span>
            )}
            {hud.hasShield && (
              <span className="arcadePowerBadge shield">
                <Shield size={13} /> Active
              </span>
            )}
            <span>{hud.flowLabel}</span>
          </div>
        </div>

        <LiveMedalBar gameId="1" score={hud.score} />

        <div
          className="arcadeCanvasWrap slalom3dWrap"
          ref={mountRef}
          role="img"
          aria-label="Shivaji Park Slalom 3D skating rink"
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY, handled: false };
          }}
          onTouchMove={(e) => {
            const start = touchStartRef.current;
            if (!start || start.handled || phase !== "go") return;
            const t = e.touches[0];
            const dx = t.clientX - start.x;
            const dy = t.clientY - start.y;
            if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) {
              start.handled = true;
              shiftLane(dx < 0 ? -1 : 1);
            } else if (dy < -32 && Math.abs(dy) > Math.abs(dx)) {
              start.handled = true;
              triggerJump();
            }
          }}
          onTouchEnd={() => {
            touchStartRef.current = null;
          }}
        >
          <span className="slalom3dZonePill">{hud.zoneName}</span>

          <div className="slalom3dPops" aria-hidden="true">
            {pops.map((p) => (
              <span
                key={p.id}
                className="slalom3dPop"
                style={{
                  color: p.color,
                  left: `${p.xPct}%`,
                  top: `${p.yPct}%`,
                  opacity: Math.min(1, p.life * 1.6),
                }}
              >
                {p.text}
              </span>
            ))}
          </div>

          {phase === "go" && <PauseButton onClick={pauseGame} />}

          {phase === "idle" && (
            <div className="arcadeOverlay arcadeStartOverlay">
              <div className="arcadeOverlayCard">
                <span className="arcadeOverlayKicker">
                  {mode === 0 ? "20-Gate 3D Sprint" : "Endless Night Court"}
                </span>
                <h3>
                  <Sparkles size={18} color="#2dd4bf" style={{ display: "inline", verticalAlign: "-3px", marginRight: 6 }} />
                  {meta.title}
                </h3>
                <p>
                  {mode === 0
                    ? "Carve through 20 3D slalom gates at Shivaji Park. Graze cones for bonus points and jump hurdles with 360° spins!"
                    : "Endless 3D night-court slalom. Speed ramps across Morning, Sunset, Floodlight Night, and Finals!"}
                </p>
                <div className="arcadeOverlayActions">
                  <button
                    type="button"
                    className="arcadeBtnPrimary"
                    onClick={startGame}
                  >
                    <Play size={16} fill="currentColor" /> Start 3D Run
                  </button>
                  <button
                    type="button"
                    className="arcadeBtnGhost"
                    onClick={toggleHelp}
                  >
                    <BookOpen size={15} /> Guide
                  </button>
                </div>
              </div>
            </div>
          )}

          {phase === "paused" && (
            <PauseOverlay
              onQuit={quitRun}
              onResume={resumeGame}
              onRestart={startGame}
              onOpenHelp={toggleHelp}
            />
          )}

          {phase === "done" && summary && (
            <FinishOverlay
              onQuit={quitRun}
              gameId="1"
              summary={summary}
              onPlayAgain={startGame}
            />
          )}
        </div>

        <div className="arcadeSteerRow">
          <ArcadeTapButton
            type="button"
            className="arcadeSteerBtn"
            disabled={phase !== "go"}
            onPress={() => shiftLane(-1)}
          >
            <ArrowLeft size={20} />
            <span>Carve Left</span>
            <small>← / A</small>
          </ArcadeTapButton>
          <ArcadeTapButton
            type="button"
            className="arcadeSteerBtn accent"
            disabled={phase !== "go"}
            onPress={triggerJump}
          >
            <ArrowUp size={20} />
            <span>Jump Hurdle (360°)</span>
            <small>Space / ↑</small>
          </ArcadeTapButton>
          <ArcadeTapButton
            type="button"
            className="arcadeSteerBtn"
            disabled={phase !== "go"}
            onPress={() => shiftLane(1)}
          >
            <ArrowRight size={20} />
            <span>Carve Right</span>
            <small>→ / D</small>
          </ArcadeTapButton>
        </div>
      </div>
    </div>
  );
}
