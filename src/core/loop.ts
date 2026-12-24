export const FIXED_DT = 1 / 120;

export interface LoopHandles {
  stop: () => void;
}

export function startFixedLoop(
  update: (dt: number) => void,
  render: (alpha: number) => void,
  options?: { maxFrame?: number },
): LoopHandles {
  const maxFrame = options?.maxFrame ?? 0.25;
  let last = performance.now();
  let accumulator = 0;
  let raf = 0;
  let running = true;

  const frame = (now: number) => {
    if (!running) return;
    let frameTime = (now - last) / 1000;
    last = now;
    if (frameTime > maxFrame) frameTime = maxFrame;
    accumulator += frameTime;
    while (accumulator >= FIXED_DT) {
      update(FIXED_DT);
      accumulator -= FIXED_DT;
    }
    render(accumulator / FIXED_DT);
    raf = requestAnimationFrame(frame);
  };

  raf = requestAnimationFrame(frame);
  return {
    stop: () => {
      running = false;
      cancelAnimationFrame(raf);
    },
  };
}

/** Headless stepper used by tests to prove frame-rate independence. */
export function simulateFixed(
  update: (dt: number) => void,
  seconds: number,
  renderHz: number,
): void {
  const frameNs = Math.round(1_000_000_000 / renderHz);
  const fixedNs = Math.round(1_000_000_000 * FIXED_DT);
  const totalNs = Math.round(seconds * 1_000_000_000);
  let accumulator = 0;
  let elapsed = 0;
  while (elapsed < totalNs) {
    const step = Math.min(frameNs, totalNs - elapsed);
    accumulator += step;
    elapsed += step;
    while (accumulator >= fixedNs) {
      update(FIXED_DT);
      accumulator -= fixedNs;
    }
  }
}
