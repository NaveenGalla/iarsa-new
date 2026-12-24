import type { GameId } from "./types";

export interface GuideStep {
  title: string;
  detail: string;
}

export interface GuideControl {
  action: string;
  keys: string[];
  touch: string;
}

export interface GuideModeInfo {
  name: string;
  summary: string;
}

export interface GameGuide {
  gameId: GameId;
  tagline: string;
  quickSteps: [GuideStep, GuideStep, GuideStep];
  controls: GuideControl[];
  modesDetail: [GuideModeInfo, GuideModeInfo];
  scoringRules: string[];
  difficultyNotes: {
    rookie: string;
    club: string;
    national: string;
  };
  proTips: string[];
}

const GUIDES: Record<GameId, GameGuide> = {
  "0": {
    gameId: "0",
    tagline: "Play the tune with your skates and win the crowd, one song at a time.",
    quickSteps: [
      {
        title: "Hit the Ring",
        detail: "Press a pad when its note lands on the ring. Hold long notes to the end, and press both pads for joined notes.",
      },
      {
        title: "Keep the Crowd",
        detail: "Hits fill the crowd meter and misses drain it. If it empties, the show is over.",
      },
      {
        title: "Fire Fever",
        detail: "Good timing charges Fever. When it is full, choose your moment for double points.",
      },
    ],
    controls: [
      { action: "Glide", keys: ["A", "1", "←"], touch: "Tap the first pad" },
      { action: "Spin", keys: ["S", "2", "↑"], touch: "Tap the second pad" },
      { action: "Jump", keys: ["D", "3", "→"], touch: "Tap the third pad" },
      { action: "Pose", keys: ["F", "4", "↓"], touch: "Tap the fourth pad" },
      { action: "Fever", keys: ["Space"], touch: "Tap the Fever button" },
      { action: "Pause", keys: ["P"], touch: "Pause button" },
    ],
    modesDetail: [
      {
        name: "Tour",
        summary:
          "Songs with three stars each: finish the show, reach 80% accuracy, and meet the song’s own target. Finishing a song opens the next. A daily remix gives one song a twist, the same for everyone that day.",
      },
      {
        name: "Choreo Memory",
        summary:
          "8 rounds starting with 3 moves and growing by 1 each round. Watch the routine, then copy it on the beat. A round with a slip costs a heart.",
      },
    ],
    scoringRules: [
      "Tour: Perfect earns full points, Great 75% and Good 45%. A 50 combo adds half again, and Fever doubles everything.",
      "Tour: when the coach shows a phrase, repeat it on the “?” notes. A clean copy wins the crowd and charges Fever.",
      "Choreo Memory: scored like a song, and three judges mark every round. Harder levels are worth more.",
    ],
    difficultyNotes: {
      rookie: "Choreo Memory: 92 BPM · 3 hearts",
      club: "Choreo Memory: 108 BPM · 2 hearts",
      national: "Choreo Memory: 124 BPM · 1 heart",
    },
    proTips: [
      "Turn the sound on. The notes are the melody, so your ears will find the beat before your eyes do.",
      "Save Fever for a chorus, when the notes come thick and fast.",
      "Say the coach’s moves out loud as they appear. It helps more than staring.",
    ],
  },
  "1": {
    gameId: "1",
    tagline: "Carve through designed slalom levels at Shivaji Park.",
    quickSteps: [
      {
        title: "Carve and jump",
        detail: "Hold left or right, or drag on a phone. Space or a flick up jumps bars. Ramps launch you on their own.",
      },
      {
        title: "Follow the lit gates",
        detail: "Skate over each lit strip to pass the gate. Every gate in a row is worth a little more.",
      },
      {
        title: "Earn three stars",
        detail: "One for finishing, one for finishing without a hit, and one for the level’s own target.",
      },
    ],
    controls: [
      { action: "Carve Left / Right", keys: ["←", "→", "A", "D"], touch: "Drag anywhere" },
      { action: "Jump", keys: ["Space", "↑", "W"], touch: "Flick up, or tap with a second finger" },
      { action: "Pause", keys: ["P", "Esc"], touch: "Pause button" },
    ],
    modesDetail: [
      {
        name: "Levels",
        summary:
          "Finish a level to open the next. Beat the boss to open the next world, or get there early with enough stars.",
      },
      {
        name: "Endless Slalom",
        summary:
          "Pieces of the levels in a new order every run, faster and tighter each stage. Up to stage 10, a stage without a hit wins back a heart.",
      },
    ],
    scoringRules: [
      "Stars pay 25 points. Gates pay 27 to 45, rising with your streak.",
      "Edge Graze pays 20 to 60 for skimming a cone. Closer pays more.",
      "Clean jumps pay 40, air stars 35, linked ramps 80, clocks 30, boosts 40 and passing a skater 40.",
      "From Style Heat on, quick moves in a row build a combo: up to 60 extra points a move.",
      "Finishing a level pays 200, plus 100 for each heart left, up to three.",
      "In Endless, each stage pays 100, and all points are multiplied by the difficulty.",
    ],
    difficultyNotes: {
      rookie: "Endless only · Gentle speed · 3 Hearts · ×1.0 score",
      club: "Endless only · Faster · 3 Hearts · ×1.2 score",
      national: "Endless only · Full speed · 2 Hearts · ×1.45 score",
    },
    proTips: [
      "Look two gates ahead, not at the skater.",
      "Start each carve early. Building speed sideways takes a moment.",
      "Stuck on a level? After three failed tries you can take an easier try with five hearts.",
    ],
  },
};

export function getGameGuide(id: GameId): GameGuide {
  return GUIDES[id] ?? GUIDES["0"];
}
