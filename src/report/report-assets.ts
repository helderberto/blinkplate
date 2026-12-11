import { TOKEN_HEADER, TOKEN_META } from '@/shared/constants';

export const REPORT_CSS = `
:root{color-scheme:light dark;--bg:light-dark(#ecebe7,#0a0d14);--surface:light-dark(#f7f6f3,#131824);--raised:light-dark(#fff,#1a2030);--ink:light-dark(#26251e,#e9edf3);--mute:light-dark(#5f5d55,#8f9aab);--rule:light-dark(#d3d2ce,#232b3b);--accent:light-dark(#2456d6,#5ab9fc);--on-accent:light-dark(#fff,#06101c);--broken:light-dark(#b42318,#ff6b5f);--changed:light-dark(#a15c00,#f5b44a);--approved:var(--accent);--unchanged:light-dark(#1d7a4c,#46d19a);--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--ease:cubic-bezier(.2,.7,.2,1)}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.55 system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
header,main{max-width:1280px;margin:0 auto;padding:0 max(4vw,16px)}
header{padding-top:40px;padding-bottom:32px}
.brand{display:flex;align-items:center;gap:12px}
.mark{width:28px;height:28px;fill:none;stroke:var(--accent);stroke-width:1.8}
.mark rect:last-child{fill:color-mix(in srgb,var(--accent) 18%,transparent)}
h1{font-size:clamp(24px,3vw,34px);font-weight:500;letter-spacing:-.03em;margin:0}
.lede{color:var(--mute);margin:8px 0 24px}
.stats{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(4,1fr);border:1px solid var(--rule);border-radius:4px;background:var(--surface)}
.stat{padding:14px 18px;color:var(--mute);font:500 12px/1.2 var(--mono);text-transform:uppercase;letter-spacing:.06em}
.stat+.stat{border-left:1px solid var(--rule)}
.stat b{display:block;font:500 30px/1.1 system-ui,sans-serif;letter-spacing:-.03em;color:var(--ink);margin-bottom:4px;text-transform:none}
.stat.broken b{color:var(--broken)}.stat.changed b{color:var(--changed)}
.card{border:1px solid var(--rule);border-radius:4px;margin:0 0 16px;background:var(--surface);overflow:hidden;transition:border-color .2s var(--ease)}
.card:hover{border-color:color-mix(in srgb,var(--accent) 45%,var(--rule))}
.head{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;padding:12px 16px;border-bottom:1px solid var(--rule)}
.head h2{font-size:16px;font-weight:600;letter-spacing:-.01em;margin:0}
.viewport{font:500 12px var(--mono);color:var(--mute);border:1px solid var(--rule);border-radius:3px;padding:2px 6px;margin-left:4px;vertical-align:2px}
.badge{display:inline-flex;align-items:center;gap:6px;font:600 11px/1 var(--mono);text-transform:uppercase;letter-spacing:.08em;padding:6px 8px;border-radius:3px;background:color-mix(in srgb,currentColor 12%,transparent)}
.badge::before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.badge.broken{color:var(--broken)}.badge.changed{color:var(--changed)}.badge.approved{color:var(--approved)}.badge.unchanged{color:var(--unchanged)}
.detail{color:var(--mute);font:13px var(--mono)}
.views{margin-left:auto;display:flex;padding:2px;border:1px solid var(--rule);border-radius:4px;background:var(--bg)}
button{font:500 13px system-ui,sans-serif;min-height:32px;padding:0 12px;border:0;border-radius:3px;cursor:pointer;transition:transform .15s var(--ease),background-color .15s,color .15s}
button:hover:not(:disabled){transform:translateY(-1px)}
button:active:not(:disabled){transform:translateY(0) scale(.98)}
.views button{background:transparent;color:var(--mute)}
.views button:hover{color:var(--ink)}
.views button[aria-pressed=true]{background:var(--raised);color:var(--ink);box-shadow:0 1px 2px rgb(0 0 0/.18)}
.body{padding:16px;overflow-x:auto;background:var(--bg)}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;align-items:start}
figure{margin:0}
figcaption{font:500 11px var(--mono);text-transform:uppercase;letter-spacing:.08em;color:var(--mute);margin-bottom:8px}
img{display:block;max-width:100%;max-height:78vh;width:auto;border:1px solid var(--rule);border-radius:2px;background:#fff}
.slider{display:inline-block;max-width:100%}
.frame{position:relative}
.frame .top{position:absolute;top:0;bottom:0;left:0;overflow:hidden;width:50%;border-right:2px solid var(--accent);box-shadow:2px 0 12px rgb(0 0 0/.25)}
.frame .top img{max-width:none;max-height:none}
.slider input{display:block;width:100%;margin-top:12px;accent-color:var(--accent)}
[data-view=diff] img{background:#000}
[hidden]{display:none!important}
ul.problems{margin:0;padding:14px 16px 14px 34px;font:13px/1.6 var(--mono);color:var(--broken);background:color-mix(in srgb,var(--broken) 7%,var(--surface));border-left:3px solid var(--broken)}
.pick{display:inline-flex;align-items:center;gap:8px;font-weight:500;font-size:13px;cursor:pointer;padding:6px 10px;border:1px solid var(--rule);border-radius:3px;transition:border-color .15s,background-color .15s}
.pick:hover{border-color:var(--accent)}
.pick:has(input:checked){border-color:var(--accent);background:color-mix(in srgb,var(--accent) 12%,transparent)}
.pick input{accent-color:var(--accent);margin:0}
.approve{position:sticky;bottom:12px;z-index:2;display:grid;grid-template-columns:1fr auto;gap:4px 16px;align-items:center;margin:24px 0 16px;padding:14px 18px;border:1px solid color-mix(in srgb,var(--accent) 40%,var(--rule));border-radius:4px;background:color-mix(in srgb,var(--raised) 92%,transparent);backdrop-filter:blur(8px);box-shadow:0 10px 30px rgb(0 0 0/.25)}
.approve h2{font-size:15px;margin:0}
.approve .detail{font-family:inherit;margin:0;grid-column:1}
.approve #approve,.approve #manual{grid-column:2;grid-row:1/span 2}
.approve #approve,#copy{background:var(--accent);color:var(--on-accent);padding:0 16px;min-height:38px}
.approve button:disabled{opacity:.45;cursor:not-allowed}
#manual{display:flex;gap:8px;align-items:center}
.approve pre{margin:0;max-width:52vw;padding:9px 12px;overflow-x:auto;font:12px var(--mono);border:1px solid var(--rule);border-radius:3px;background:var(--bg)}
#approve-status{grid-column:1/-1;margin:0;font:13px var(--mono);color:var(--accent)}
#approve-status:empty{display:none}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
details{margin:8px 0 48px;border:1px solid var(--rule);border-radius:4px;background:var(--surface)}
summary{cursor:pointer;padding:14px 16px;font:500 12px var(--mono);text-transform:uppercase;letter-spacing:.08em;color:var(--mute)}
summary:hover{color:var(--ink)}
details[open] summary{border-bottom:1px solid var(--rule)}
details .card{margin:16px;border-color:var(--rule)}
@media (max-width:720px){.stats{grid-template-columns:repeat(2,1fr)}.stat:nth-child(3){border-left:0}.stat:nth-child(n+3){border-top:1px solid var(--rule)}.views{margin-left:0}.approve{grid-template-columns:1fr}.approve #approve,.approve #manual{grid-column:1;grid-row:auto}#manual{flex-direction:column;align-items:stretch}.approve pre{max-width:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important}button:hover:not(:disabled),button:active:not(:disabled){transform:none}}
`;

export const REPORT_JS = `
document.querySelectorAll('.card').forEach((card) => {
  const buttons = card.querySelectorAll('.views button');
  buttons.forEach((button) => button.addEventListener('click', () => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    card.querySelectorAll('.body [data-view]').forEach((view) => { view.hidden = view.dataset.view !== button.dataset.view; });
    window.dispatchEvent(new Event('resize'));
  }));
  const range = card.querySelector('.slider input');
  if (range) {
    const top = card.querySelector('.frame .top');
    const under = card.querySelector('.frame > img');
    const sync = () => { top.style.width = range.value + '%'; top.querySelector('img').style.width = under.offsetWidth + 'px'; };
    range.addEventListener('input', sync);
    under.addEventListener('load', sync);
    window.addEventListener('resize', sync);
    sync();
  }
});

const approve = document.querySelector('.approve');
if (approve) {
  const token = document.querySelector('meta[name="${TOKEN_META}"]')?.content;
  const boxes = [...document.querySelectorAll('input[data-page]')];
  const button = approve.querySelector('#approve');
  const manual = approve.querySelector('#manual');
  const command = approve.querySelector('#command');
  const copy = approve.querySelector('#copy');
  const status = approve.querySelector('#approve-status');
  const pages = () => [...new Set(boxes.filter((box) => box.checked).map((box) => box.dataset.page))];
  const refresh = () => {
    const list = pages().join(', ');
    command.textContent = list === ''
      ? 'Tick a page to build the command.'
      : 'git commit --allow-empty -m "' + approve.dataset.message + '" --trailer "' + approve.dataset.trailer + ': ' + list + '"';
    button.disabled = list === '';
    copy.disabled = list === '';
  };
  boxes.forEach((box) => box.addEventListener('change', () => {
    boxes.filter((other) => other.dataset.page === box.dataset.page).forEach((other) => { other.checked = box.checked; });
    status.textContent = '';
    refresh();
  }));
  button.hidden = !token;
  manual.hidden = Boolean(token);
  copy.addEventListener('click', () => {
    navigator.clipboard.writeText(command.textContent).then(
      () => { status.textContent = 'Command copied.'; },
      () => { status.textContent = 'Copy failed. Select the command and copy it.'; },
    );
  });
  button.addEventListener('click', async () => {
    const chosen = pages();
    button.disabled = true;
    status.textContent = 'Committing...';
    try {
      const response = await fetch('/api/approve', {
        method: 'POST',
        headers: { 'content-type': 'application/json', '${TOKEN_HEADER}': token },
        body: JSON.stringify({ pages: chosen }),
      });
      const body = await response.json();
      status.textContent = response.ok
        ? 'Committed approval for ' + chosen.join(', ') + '. Push to re-run CI.'
        : 'Approval failed: ' + body.error;
    } catch (error) {
      status.textContent = 'Approval failed: ' + error.message;
    }
    button.disabled = false;
  });
  refresh();
}
`;
