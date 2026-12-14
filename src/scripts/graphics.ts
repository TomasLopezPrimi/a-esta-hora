// Measure the page while it animates, without guessing from device specs.
const desktop = matchMedia('(min-width: 701px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
const minFps = 25;
export let reducedEffects = false;

let monitoring = false;
let active = false;
let frame = 0;
let previous = 0;
let elapsed = 0;
let frames = 0;
let slowWindows = 0;
let onReduce: () => void;

function resetSample() {
  cancelAnimationFrame(frame);
  frame = 0;
  previous = 0;
  elapsed = frames = slowWindows = 0;
  active = false;
}

function setMonitoring(enabled: boolean) {
  resetSample();
  monitoring = enabled;
  if (enabled) document.addEventListener('scroll', markAnimation, { passive: true });
  else document.removeEventListener('scroll', markAnimation);
}

// The cursor, light and scroll can all run in the same frame. Count it once.
export function markAnimation() {
  if (!monitoring || document.hidden || document.readyState !== 'complete') return;
  active = true;
  if (!frame) frame = requestAnimationFrame(sample);
}

function sample(now: number) {
  if (!active || document.hidden) {
    resetSample();
    return;
  }
  active = false;
  if (previous) {
    // Limit the weight of an isolated stall. Require two consecutive
    // one-second windows below the threshold before switching for this visit.
    elapsed += Math.min(now - previous, 100);
    frames++;
    if (elapsed >= 1000) {
      slowWindows = frames * 1000 / elapsed < minFps ? slowWindows + 1 : 0;
      elapsed = frames = 0;
      if (slowWindows >= 2) {
        reducedEffects = true;
        document.documentElement.classList.add('reduced-effects');
        setMonitoring(false);
        onReduce();
        return;
      }
    }
  }
  previous = now;
  frame = requestAnimationFrame(sample);
}

export function initGraphics(handleReduction: () => void) {
  onReduce = handleReduction;
  setMonitoring(desktop.matches);
  desktop.addEventListener('change', () => {
    setMonitoring(desktop.matches);
    reducedEffects = false;
    document.documentElement.classList.remove('reduced-effects');
  });
  document.addEventListener('visibilitychange', resetSample);
}
