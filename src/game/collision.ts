export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface Aabb {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function circleHitsAabb(circle: Circle, box: Aabb): boolean {
  const nearestX = Math.max(box.x, Math.min(circle.x, box.x + box.w));
  const nearestY = Math.max(box.y, Math.min(circle.y, box.y + box.h));
  const dx = circle.x - nearestX;
  const dy = circle.y - nearestY;
  return dx * dx + dy * dy <= circle.r * circle.r;
}

export function circleHitsCircle(a: Circle, b: Circle): boolean {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.r + b.r;
  return dx * dx + dy * dy <= r * r;
}

export function pointInAabb(x: number, y: number, box: Aabb): boolean {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

export function gapDistance(
  birdY: number,
  birdR: number,
  gapTop: number,
  gapBottom: number,
): number {
  const topClear = birdY - birdR - gapTop;
  const botClear = gapBottom - (birdY + birdR);
  return Math.min(topClear, botClear);
}
