export const NAV_JS = `
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const pages = $$('.page');
const rows = $$('.row');
const keys = $('#keys');
const current = () => pages.find((p) => p.id === location.hash.slice(1)) ?? pages[0];
const show = () => {
  const page = current();
  pages.forEach((p) => { p.hidden = p !== page; });
  rows.forEach((row) => {
    const on = row.getAttribute('href') === '#' + page.id;
    row.toggleAttribute('aria-current', on);
    if (on) { row.scrollIntoView({ block: 'nearest' }); }
  });
  $('.pages').scrollTop = 0;
};
const pick = (page, name) => {
  $$('[data-tab]', page).forEach((tab) => tab.setAttribute('aria-selected', String(tab.dataset.tab === name)));
  $$('[data-vp]', page).forEach((panel) => { panel.hidden = panel.dataset.vp !== name; });
};
const nextViewport = () => {
  const page = current();
  const names = $$('[data-tab]', page).map((tab) => tab.dataset.tab);
  const at = names.indexOf($('[data-tab][aria-selected=true]', page).dataset.tab);
  pick(page, names[(at + 1) % names.length]);
};
const MODES = ['diff', 'new', 'base', 'pair', 'slider', 'blink'];
const setMode = (mode) => {
  document.body.dataset.mode = mode;
  $$('[data-mode-btn]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modeBtn === mode)));
};
const go = (step) => {
  location.hash = pages[(pages.indexOf(current()) + step + pages.length) % pages.length].id;
  show();
};
const flag = (button, name) => {
  const on = button.getAttribute('aria-pressed') !== 'true';
  $$('.' + button.className).forEach((b) => b.setAttribute('aria-pressed', String(on)));
  document.body.toggleAttribute('data-' + name, on);
};
const hold = (on) => document.body.toggleAttribute('data-hold', on);
window.addEventListener('hashchange', show);
$('#q').addEventListener('input', (event) => {
  const q = event.target.value.toLowerCase();
  rows.forEach((row) => { row.parentElement.hidden = !row.dataset.page.toLowerCase().includes(q); });
});
document.addEventListener('click', (event) => {
  const hit = (selector) => event.target.closest(selector);
  const tab = hit('[data-tab]');
  if (tab) { pick(tab.closest('.page'), tab.dataset.tab); }
  if (hit('[data-mode-btn]')) { setMode(hit('[data-mode-btn]').dataset.modeBtn); }
  if (hit('.zoom')) { flag(hit('.zoom'), 'zoom'); }
  if (hit('.pause')) { flag(hit('.pause'), 'paused'); }
  if (hit('#help')) { keys.showModal(); }
});
$$('.hold').forEach((button) => {
  button.addEventListener('pointerdown', () => hold(true));
  button.addEventListener('keydown', (event) => { if (event.key === ' ' || event.key === 'Enter') { hold(true); } });
  ['pointerup', 'pointerleave', 'keyup', 'blur'].forEach((type) => button.addEventListener(type, () => hold(false)));
});
document.addEventListener('input', (event) => {
  if (event.target.matches('.cmp input')) { event.target.closest('.cmp').style.setProperty('--pos', event.target.value + '%'); }
});
document.addEventListener('keydown', (event) => {
  const { key, target } = event;
  if (event.metaKey || event.ctrlKey || event.altKey || target.matches('input[type=search],input[type=range]')) { return; }
  const page = current();
  const actions = {
    j: () => go(1), k: () => go(-1), ArrowRight: () => go(1), ArrowLeft: () => go(-1),
    a: () => $('input[data-page]', page)?.click(), r: () => $('.reject', page)?.click(), v: nextViewport,
    '?': () => { if (keys.open) { keys.close(); } else { keys.showModal(); } },
  };
  const action = actions[key] ?? (MODES[key - 1] ? () => setMode(MODES[key - 1]) : null);
  if (action && (!keys.open || key === '?')) { event.preventDefault(); action(); }
});
setMode('pair');
show();
`;
