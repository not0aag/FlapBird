export interface BirdBody {
  x: number;
  y: number;
  vy: number;
  rotation: number;
  radius: number;
  squash: number;
}

export interface PhysicsConfig {
  gravity: number;
  flapImpulse: number;
  maxFall: number;
  width: number;
  height: number;
  groundY: number;
  ceilingY: number;
}

export const DEFAULT_PHYSICS: Omit<PhysicsConfig, "width" | "height" | "groundY" | "ceilingY"> = {
  gravity: 1650,
  flapImpulse: -520,
  maxFall: 780,
};

export function createBird(x: number, y: number): BirdBody {
  return { x, y, vy: 0, rotation: 0, radius: 16, squash: 1 };
}

export function flapBird(bird: BirdBody, impulse = DEFAULT_PHYSICS.flapImpulse): void {
  bird.vy = impulse;
  bird.squash = 0.78;
}

export function stepBird(bird: BirdBody, dt: number, cfg: PhysicsConfig, hover = false): void {
  if (hover) {
    bird.vy = Math.sin(performanceNowSafe() / 180) * 18;
    bird.y += bird.vy * dt;
    bird.rotation *= 0.9;
  } else {
    bird.vy = Math.min(cfg.maxFall, bird.vy + cfg.gravity * dt);
    bird.y += bird.vy * dt;
    const targetRot = Math.max(-0.55, Math.min(1.15, bird.vy / 520));
    bird.rotation += (targetRot - bird.rotation) * Math.min(1, dt * 10);
  }
  bird.squash += (1 - bird.squash) * Math.min(1, dt * 12);
}

function performanceNowSafe(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

export function birdHitsBounds(bird: BirdBody, cfg: PhysicsConfig): boolean {
  return bird.y - bird.radius <= cfg.ceilingY || bird.y + bird.radius >= cfg.groundY;
}

export function clampBird(bird: BirdBody, cfg: PhysicsConfig): void {
  bird.y = Math.max(cfg.ceilingY + bird.radius, Math.min(cfg.groundY - bird.radius, bird.y));
}
