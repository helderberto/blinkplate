export const REPORT_CSS = `
:root{color-scheme:light dark;--bg:light-dark(#fff,#0f1115);--ink:light-dark(#15171c,#e6e9ee);--mute:light-dark(#5d6470,#9aa2ae);--rule:light-dark(#e2e5ea,#272c35);--panel:light-dark(#f4f5f7,#171a20);--broken:#d92d20;--changed:#e08a00;--approved:#2f6fed;--unchanged:#1f9d55}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.5 system-ui,-apple-system,Segoe UI,sans-serif}
header,main{max-width:1240px;margin:0 auto;padding:24px max(4vw,16px)}
h1{font-size:28px;margin:0 0 4px;letter-spacing:-.01em}
.counts{display:flex;flex-wrap:wrap;gap:8px 18px;color:var(--mute)}
.counts b{color:var(--ink)}
.card{border:1px solid var(--rule);border-radius:10px;margin:0 0 20px;overflow:hidden}
.head{display:flex;flex-wrap:wrap;align-items:center;gap:8px 14px;padding:12px 16px;background:var(--panel)}
.head h2{font-size:17px;margin:0}
.badge{font-size:13px;font-weight:700;color:#fff;border-radius:999px;padding:2px 10px}
.broken{background:var(--broken)}.changed{background:var(--changed)}.approved{background:var(--approved)}.unchanged{background:var(--unchanged)}
.detail{color:var(--mute)}
.views{margin-left:auto;display:flex;gap:4px}
.views button{font:inherit;font-size:13px;min-height:32px;padding:0 12px;border:1px solid var(--rule);border-radius:6px;background:var(--bg);color:var(--ink);cursor:pointer}
.views button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
.body{padding:16px;overflow-x:auto}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
.pair figure{margin:0}
figcaption{font-size:13px;color:var(--mute);margin-bottom:6px}
img{display:block;max-width:100%;border:1px solid var(--rule)}
.slider{display:inline-block;max-width:100%}
.frame{position:relative}
.frame .top{position:absolute;top:0;bottom:0;left:0;overflow:hidden;width:50%;border-right:2px solid var(--broken)}
.frame .top img{max-width:none}
.slider input{display:block;width:100%;margin-top:8px}
[hidden]{display:none!important}
ul.problems{margin:0;padding:16px 16px 16px 34px;color:var(--broken)}
details{margin-top:8px}summary{cursor:pointer;font-weight:600}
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
`;
