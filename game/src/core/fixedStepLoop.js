/**
 * Fixed 120 Hz simulation scheduler with frame accumulator cap and hit-stop freeze.
 */
export const FIXED_DT = 1 / 120;

export function createFixedStepLoop(onStep, onRender) {
  let accumulator = 0;
  let lastTime = 0;
  let hitStop = 0;
  let running = false;
  let rafId = 0;

  function triggerHitStop(seconds) {
    hitStop = Math.max(hitStop, seconds);
  }

  function frame(now) {
    if (!running) return;
    if (!lastTime) lastTime = now;
    const elapsed = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
    lastTime = now;

    if (hitStop > 0) {
      hitStop = Math.max(0, hitStop - elapsed);
    } else {
      accumulator += elapsed;
      let substeps = 0;
      while (accumulator >= FIXED_DT && substeps < 8) {
        onStep(FIXED_DT);
        accumulator -= FIXED_DT;
        substeps++;
      }
      if (substeps >= 8) accumulator = 0;
    }
    onRender(elapsed);
    rafId = requestAnimationFrame(frame);
  }

  return {
    start() {
      if (running) return;
      running = true;
      lastTime = 0;
      rafId = requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    },
    triggerHitStop,
  };
}
