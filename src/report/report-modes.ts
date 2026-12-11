const MODES = [
  ['diff', 'Diff'],
  ['new', 'New'],
  ['base', 'Baseline'],
  ['pair', 'Side by side'],
  ['slider', 'Slider'],
  ['blink', 'Blink'],
] as const;

export const renderModes = (): string =>
  `<div class="cbar"><div class="seg" role="group" aria-label="Compare mode">${MODES.map(([mode, label], at) => `<button data-mode-btn="${mode}" data-k="${at + 1}" aria-pressed="${mode === 'pair'}">${label}</button>`).join('')}</div>
<span class="blinkbar"><button class="pause" aria-pressed="false">Pause</button><button class="hold">Hold to compare</button></span>
<button class="zoom" aria-pressed="false">100%</button></div>`;
