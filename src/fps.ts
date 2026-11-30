// A frame-rate counter for measuring speed (PLAN phase 5). It only appears when the
// address ends in ?fps. When it is hidden, nothing is made and nothing is counted.

/** Each second, the box shows the frames drawn and the average milliseconds per frame. */
export function startFrameCounter(): ((seconds: number) => void) | null {
  if (!new URLSearchParams(window.location.search).has('fps')) return null;
  const box = document.createElement('div');
  box.className = 'fps';
  box.textContent = '… fps';
  document.body.appendChild(box);

  let frames = 0;
  let total = 0;
  return (seconds) => {
    frames++;
    total += seconds;
    if (total < 1) return;
    box.textContent = `${Math.round(frames / total)} fps · ${((total * 1000) / frames).toFixed(1)} ms`;
    frames = 0;
    total = 0;
  };
}
