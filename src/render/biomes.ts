export interface Biome {
  id: string;
  name: string;
  hindi: string;
  skyDay: [string, string];
  skyNight: [string, string];
  far: string;
  mid: string;
  near: string;
  ground: string;
  pipe: string;
  pipeDark: string;
  accent: string;
  weather: "clear" | "rain" | "snow" | "petals" | "fireflies" | "dust";
  scale: number[];
}

export const BIOMES: Biome[] = [
  {
    id: "ghats",
    name: "Sunrise Ghats",
    hindi: "घाट",
    skyDay: ["#f7c27a", "#f28b50"],
    skyNight: ["#1b2a4a", "#3d2a4a"],
    far: "#c46a4a",
    mid: "#8c3f3a",
    near: "#5c2e32",
    ground: "#c9a36a",
    pipe: "#d9783a",
    pipeDark: "#9a4a22",
    accent: "#ffe1a8",
    weather: "clear",
    scale: [261.63, 293.66, 329.63, 392.0, 440.0],
  },
  {
    id: "monsoon",
    name: "Monsoon Jungle",
    hindi: "मानसून",
    skyDay: ["#6f8f7a", "#3d5c4a"],
    skyNight: ["#102018", "#1a3328"],
    far: "#2f5a3c",
    mid: "#1f4330",
    near: "#143024",
    ground: "#3d5a32",
    pipe: "#3f7a45",
    pipeDark: "#24552c",
    accent: "#b7e0c2",
    weather: "rain",
    scale: [220.0, 246.94, 293.66, 329.63, 369.99],
  },
  {
    id: "himalaya",
    name: "Himalayan Peaks",
    hindi: "हिमालय",
    skyDay: ["#cfe4f5", "#8fb4d4"],
    skyNight: ["#0d1a2b", "#1c3148"],
    far: "#d9e6f2",
    mid: "#8aa0b8",
    near: "#4d6278",
    ground: "#dfe8ef",
    pipe: "#7f97ad",
    pipeDark: "#4d6478",
    accent: "#ffffff",
    weather: "snow",
    scale: [293.66, 329.63, 349.23, 392.0, 440.0],
  },
  {
    id: "desert",
    name: "Rajasthan Dunes",
    hindi: "मरुस्थल",
    skyDay: ["#f3d19a", "#e2a15a"],
    skyNight: ["#2a1c28", "#4a2c28"],
    far: "#d4a066",
    mid: "#b07a42",
    near: "#8a5a2e",
    ground: "#e0b56a",
    pipe: "#c9843a",
    pipeDark: "#8a5420",
    accent: "#ffe6b0",
    weather: "dust",
    scale: [246.94, 277.18, 329.63, 369.99, 415.3],
  },
  {
    id: "diwali",
    name: "Night of Diyas",
    hindi: "दीये",
    skyDay: ["#2a2150", "#4a2d62"],
    skyNight: ["#0b1024", "#1a1438"],
    far: "#2a2450",
    mid: "#1c1838",
    near: "#121024",
    ground: "#2a2438",
    pipe: "#c9a227",
    pipeDark: "#8a6a12",
    accent: "#ffd56a",
    weather: "fireflies",
    scale: [261.63, 311.13, 349.23, 392.0, 466.16],
  },
  {
    id: "holi",
    name: "Holi Festival",
    hindi: "होली",
    skyDay: ["#f7d6ea", "#f3a6c8"],
    skyNight: ["#3a1840", "#5a2858"],
    far: "#e07aa8",
    mid: "#c45a8a",
    near: "#8a3a68",
    ground: "#f0c27a",
    pipe: "#e85d75",
    pipeDark: "#a83258",
    accent: "#fff1a8",
    weather: "petals",
    scale: [261.63, 329.63, 392.0, 440.0, 523.25],
  },
];

export function biomeForProgress(gatesPassed: number): Biome {
  const index = Math.floor(gatesPassed / 8) % BIOMES.length;
  return BIOMES[index] as Biome;
}

export function lerpColor(a: string, b: string, t: number): string {
  const pa = hexToRgb(a);
  const pb = hexToRgb(b);
  const mix = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${mix(pa[0], pb[0])}, ${mix(pa[1], pb[1])}, ${mix(pa[2], pb[2])})`;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function dayNightAmount(time: number): number {
  const cycle = (Math.sin(time / 28) + 1) / 2;
  return cycle;
}
