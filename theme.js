// Sets the colors before the page draws, so the screen never flashes the wrong ones.
// The colors themselves are in style.css. What someone picks is saved on their own phone.
self.LOOK = (() => {
  'use strict';
  const KEY = 'printlist.look', root = document.documentElement, night = matchMedia('(prefers-color-scheme: dark)');
  const LOOKS = ['workshop', 'ocean', 'sunset', 'grape', 'graphite', 'fantastic'], MODES = ['auto', 'light', 'dark'], TEXTS = ['normal', 'large', 'xl', 'xxl'];
  const clean = (x) => ({ look: x && LOOKS.includes(x.look) ? x.look : 'workshop', mode: x && MODES.includes(x.mode) ? x.mode : 'auto', text: x && TEXTS.includes(x.text) ? x.text : 'normal', contrast: !!x && x.contrast === 'high' ? 'high' : 'normal' });
  let now;
  try { now = clean(JSON.parse(localStorage.getItem(KEY))); } catch { now = clean(); }
  function draw() {
    root.dataset.look = now.look; root.dataset.text = now.text; root.dataset.contrast = now.contrast;
    root.toggleAttribute('data-dark', now.mode === 'dark' || (now.mode === 'auto' && night.matches));
    const bar = document.querySelector('meta[name="theme-color"]'), top = getComputedStyle(root).getPropertyValue('--top').trim();
    if (bar && top) bar.content = top;
  }
  night.addEventListener('change', draw);
  addEventListener('load', draw); // the color of the phone's top bar needs the style sheet
  draw();
  return { get: () => ({ ...now }), set(x) { now = clean({ ...now, ...x }); try { localStorage.setItem(KEY, JSON.stringify(now)); } catch { /* storage is off */ } draw(); } };
})();
