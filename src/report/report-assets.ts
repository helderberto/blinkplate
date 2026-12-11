import { STATE_ORDER } from './summary';

const FILTERS = `${STATE_ORDER.map((state) => `body:has(#f-${state}:not(:checked)) [data-g=${state}]`).join(',')}{display:none}`;

export const REPORT_CSS = `
:root{color-scheme:light dark;--bg:light-dark(#F6F5F1,#0B0E24);--tile:light-dark(#ECEBF4,#101433);--line:light-dark(#E4E2DC,#1F2448);--ink:light-dark(#101433,#F6F5F1);--mute:light-dark(#5A5E78,#A3A8C7);--blue:light-dark(#3A55E8,#5B74FF);--coral:light-dark(#FF6A4D,#FF7A5C);--on-blue:light-dark(#fff,#0B0E24);--red:light-dark(#B42318,#FF5D75);--green:light-dark(#1D7A4C,#46D19A);--edge:color-mix(in srgb,var(--mute) 50%,var(--bg));--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;--fit:calc(100vh - 280px)}
*{box-sizing:border-box;min-width:0}
body{margin:0;height:100vh;display:grid;grid-template-rows:auto 1fr;background:var(--bg);color:var(--ink);font:13px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.mark{width:22px;height:22px}.mark .b{fill:var(--blue)}.mark .c{fill:var(--coral)}.mark .o{fill:var(--ink)}
.bar{display:flex;align-items:center;gap:10px;padding:6px 14px;border-bottom:1px solid var(--line);background:var(--tile)}
.brand{font-weight:600;letter-spacing:-.03em;font-size:14px}.grow{flex:1}
.verdict{position:relative}
.verdict summary{list-style:none;cursor:pointer;padding:3px 10px;border-radius:3px;font:600 12px var(--mono);color:var(--on-blue)}
.verdict summary::-webkit-details-marker{display:none}
.verdict.fail summary{background:var(--red)}.verdict.pass summary{background:var(--green)}
.pop{position:absolute;z-index:5;top:30px;left:0;width:min(420px,88vw);padding:12px 14px;border:1px solid var(--edge);border-radius:4px;background:var(--bg);box-shadow:0 8px 24px rgb(0 0 0/.2)}
.pop p{margin:0}.pop ul{margin:8px 0;padding-left:18px}
.app{display:grid;grid-template-columns:260px 1fr;min-height:0}
.side{overflow:auto;padding:10px;border-right:1px solid var(--line);background:var(--tile)}
#q{width:100%;height:30px;padding:0 8px;font:inherit;color:inherit;background:var(--bg);border:1px solid var(--edge);border-radius:3px}
.chips{display:flex;flex-wrap:wrap;gap:4px;margin:8px 0}
.chip{position:relative;display:inline-flex;align-items:center;gap:5px;padding:2px 8px;border:1px solid var(--edge);border-radius:3px;font:12px var(--mono);color:var(--mute);cursor:pointer}
.chip input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.chip i,.dot{width:8px;height:8px;border-radius:50%;background:currentColor;flex:none}
.chip:has(:checked){color:var(--ink);background:var(--bg)}.chip:has(:focus-visible){outline:2px solid var(--blue)}
.broken i,.dot.broken{background:var(--red)}.changed i,.dot.changed{background:var(--coral)}.approved i,.dot.approved{background:var(--green)}.unchanged i,.dot.unchanged{background:var(--mute)}
.side h3{margin:12px 0 4px;font:600 11px var(--mono);text-transform:uppercase;letter-spacing:.08em;color:var(--mute)}
.side ul{list-style:none;margin:0;padding:0}
.row{display:flex;align-items:center;gap:8px;min-height:32px;padding:0 8px;border-radius:3px;color:inherit;text-decoration:none;font:13px var(--mono)}
.row:hover{background:color-mix(in srgb,var(--blue) 8%,transparent)}
.row[aria-current]{background:color-mix(in srgb,var(--blue) 16%,transparent)}
.row .nm{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pct{color:var(--mute);font-size:12px}
.row[data-state=approved],.row[data-state=unchanged]{color:var(--mute)}
.mk{width:14px;font-weight:700}[data-decision=approved] .mk{color:var(--green)}[data-decision=rejected] .mk{color:var(--red)}
[data-g]:not(:has(li:not([hidden]))){display:none}
${FILTERS}
.col{display:flex;flex-direction:column;min-height:0}
.pages{flex:1;overflow:auto;padding:14px 20px}
.ph{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}
.ph h2{margin:0;font:600 15px var(--mono)}
.badge{display:inline-flex;align-items:center;gap:6px;padding:2px 8px;border:1px solid var(--edge);border-radius:3px;font:600 11px var(--mono);text-transform:uppercase;letter-spacing:.06em}
.badge::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.badge.broken{color:var(--red)}.badge.changed::before{background:var(--coral)}.badge.approved{color:var(--green)}.badge.unchanged{color:var(--mute)}
.detail{color:var(--mute);font:12px var(--mono);margin:0}
[role=tabpanel]>.detail{margin-bottom:10px}
.impact{flex-basis:100%;margin:0;color:var(--mute)}
.tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:10px 0;padding-bottom:10px;border-bottom:1px solid var(--line)}
[role=tablist]{display:flex;gap:2px}
button{font:500 13px system-ui,sans-serif;min-height:30px;padding:0 10px;border:1px solid var(--edge);border-radius:3px;background:transparent;color:var(--ink);cursor:pointer;transition:background-color .12s}
button:hover:not(:disabled){background:color-mix(in srgb,var(--blue) 10%,transparent)}
button:active:not(:disabled){background:color-mix(in srgb,var(--blue) 20%,transparent)}
[role=tab] small{margin-left:4px;color:var(--mute);font:11px var(--mono)}
[role=tab][aria-selected=true],[aria-pressed=true]:not(.reject){background:var(--blue);border-color:var(--blue);color:var(--on-blue)}
[aria-selected=true] small{color:inherit}
.seg{display:flex}.seg button{border-radius:0;margin-left:-1px}.seg button:first-child{border-radius:3px 0 0 3px}.seg button:last-child{border-radius:0 3px 3px 0}
[data-k]::after{content:attr(data-k);margin-left:6px;opacity:.6;font:11px var(--mono)}
.choice{margin-left:auto;display:flex;gap:6px}
.pick{display:inline-flex;align-items:center;gap:6px;min-height:30px;padding:0 10px;border:1px solid var(--edge);border-radius:3px;font-weight:500;cursor:pointer}
.pick:has(:checked){background:var(--green);border-color:var(--green);color:var(--bg)}.pick input{margin:0}
.reject:hover{border-color:var(--red);color:var(--red)}
.reject[aria-pressed=true]{background:var(--red);border-color:var(--red);color:var(--bg)}
ul.problems{margin:8px 0;padding:10px 14px 10px 30px;font:13px/1.6 var(--mono);color:var(--red);border:1px solid var(--red);border-left-width:4px;border-radius:3px}
.approve{display:grid;grid-template-columns:1fr auto;gap:2px 16px;align-items:center;padding:8px 20px;border-top:1px solid var(--line);background:var(--tile)}
.approve p{margin:0}.projection{font-weight:600}
.projection[data-outcome=fail]{color:var(--red)}.projection[data-outcome=pass]{color:var(--green)}
.approve #approve,.approve #manual{grid-column:2;grid-row:1/span 2}
#approve,#copy{background:var(--blue);border-color:var(--blue);color:var(--on-blue);min-height:34px}
button:disabled{opacity:.45;cursor:not-allowed}
#manual{display:flex;gap:8px;align-items:center}
.approve pre{margin:0;max-width:44vw;padding:6px 10px;overflow-x:auto;font:12px var(--mono);border:1px solid var(--edge);border-radius:3px;background:var(--bg)}
#approve-status{grid-column:1/-1;font:12px var(--mono);color:var(--blue)}#approve-status:empty{display:none}
dialog{color:var(--ink);background:var(--bg);border:1px solid var(--edge);border-radius:4px}
dialog dl{display:grid;grid-template-columns:auto 1fr;gap:4px 16px;font:13px var(--mono)}dialog dd{margin:0;color:var(--mute)}
a{color:var(--blue)}.row,.row:hover{color:inherit}
:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
[hidden]{display:none!important}
@media (max-width:900px){
body{height:auto;display:block}.app,.col{display:block}.pages{overflow:visible;padding:12px}
.side{padding:8px;border-right:0;border-bottom:1px solid var(--line)}
#q,.chips,.side h3,#help,.approve pre,.zoom{display:none}
.groups,.groups>div,.side ul{display:flex;gap:6px}.groups{overflow-x:auto}
.side li,.groups>div{flex:none}.row{min-height:44px;border:1px solid var(--edge);white-space:nowrap}.row .nm{flex:none}
button,.pick{min-height:44px}.approve{position:sticky;bottom:0;grid-template-columns:1fr;padding:8px 12px}
.approve #approve,.approve #manual{grid-column:1;grid-row:auto}#manual{flex-direction:column;align-items:stretch}
.choice{margin-left:0;width:100%}.choice>*{flex:1;justify-content:center}
[role=tablist]{max-width:100%;overflow-x:auto}.cbar{padding:8px 12px}
:root{--fit:none}
}
`;
