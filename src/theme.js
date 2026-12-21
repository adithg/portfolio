// Canvas colors come from the CSS tokens so every palette in index.css applies to the canvases too.
let key = null,
  cache = null;
export function colors() {
  const k = document.documentElement.dataset.theme || '';
  if (k === key && cache) return cache;
  const cs = getComputedStyle(document.documentElement);
  const v = n => cs.getPropertyValue(n).trim();
  key = k;
  cache = {
    txt: v('--txt'),
    accent: v('--accent'),
    accentRgb: v('--accent-rgb'),
    hi: v('--v-hi'),
    hiRgb: v('--v-hi-rgb'),
    mid: v('--v-mid'),
    lo: v('--v-lo'),
    faint: v('--v-faint'),
    line: v('--line-hi'),
  };
  return cache;
}
