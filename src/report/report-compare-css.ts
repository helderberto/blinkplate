export const COMPARE_CSS = `
.cbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 20px;border-bottom:1px solid var(--line)}
.blinkbar{display:none;gap:4px}body[data-mode=blink] .blinkbar{display:flex}
.zoom{margin-left:auto}.cbar button{white-space:nowrap}
body:has(.page[data-state=broken]:not([hidden]),.page[data-state=unchanged]:not([hidden])) :is(.seg,.blinkbar){display:none}
figure{margin:0}
figcaption{font:11px var(--mono);text-transform:uppercase;letter-spacing:.08em;color:var(--mute);margin-bottom:6px}
img{display:block;max-width:100%;max-height:var(--fit);width:auto;height:auto;border:1px solid var(--line);background:#fff}
.cmp{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px;align-items:start}
.fb{order:-1}.fd,.tag,.cmp input{display:none}
.cmp input{width:100%;accent-color:var(--blue)}
body:is([data-mode=new],[data-mode=base],[data-mode=slider],[data-mode=blink]) .cmp{display:block;position:relative;width:fit-content;max-width:100%}
body:is([data-mode=new],[data-mode=base],[data-mode=slider],[data-mode=blink]) figcaption{display:none}
body:is([data-mode=base],[data-mode=slider],[data-mode=blink]) .fb{position:absolute;inset:0}
body:is([data-mode=base],[data-mode=slider],[data-mode=blink]) .fb img{width:100%;height:100%;max-height:none}
body[data-mode=new] .fb{display:none}
body[data-mode=diff] :is(.fn,.fb){display:none}
body[data-mode=diff] .fd{display:block}.fd img{background:#000}
body[data-mode=slider] .fb{clip-path:inset(0 calc(100% - var(--pos,50%)) 0 0)}
body[data-mode=slider] .cmp input{display:block;position:absolute;top:-34px;left:0}
body[data-mode=slider] .cmp::after{content:"";position:absolute;top:0;bottom:0;left:var(--pos,50%);width:2px;background:var(--coral)}
body:is([data-mode=slider],[data-mode=blink]) .cmp{margin-top:38px}
body[data-mode=blink] .fb{animation:flip 1.2s steps(1) infinite}
body[data-mode=blink] .tag{display:block;position:absolute;top:-30px;left:0;font:600 11px var(--mono);text-transform:uppercase}
.tag b{position:absolute;padding:2px 6px;border-radius:3px;white-space:nowrap}
.tag b:first-child{background:var(--blue);color:var(--on-blue);animation:flip 1.2s steps(1) infinite}
.tag b:last-child{background:var(--coral);color:#101433;animation:flop 1.2s steps(1) infinite}
@keyframes flip{0%{opacity:1}50%{opacity:0}}
@keyframes flop{0%{opacity:0}50%{opacity:1}}
body[data-paused] *{animation-play-state:paused!important}
body[data-hold] .fb{animation:none!important;opacity:1!important}
body[data-hold] .tag b:last-child{opacity:0!important}
body[data-hold] .tag b:first-child{opacity:1!important}
body[data-zoom] img{max-width:none;max-height:none}
body[data-zoom] :is(.cmp,figure){overflow:auto}
body[data-zoom] .cmp{grid-template-columns:repeat(2,max-content)}
@media (max-width:900px){.cbar{flex-wrap:nowrap;overflow-x:auto}[data-k]::after{display:none}body:has(.page[data-state=broken]:not([hidden]),.page[data-state=unchanged]:not([hidden])) .cbar{display:none}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}body[data-mode=blink] .fb,body[data-mode=blink] .tag b:first-child{opacity:0}body[data-mode=blink] .tag b:last-child{opacity:1}}
`;
