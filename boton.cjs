'use strict';
const {ipcRenderer}=require('electron');
window.addEventListener('DOMContentLoaded',()=>{
  const pie=document.getElementById('switch');
  if(!pie)return;
  const estilo=document.createElement('style');
  estilo.textContent=`
    #buscar-version{display:inline-flex;align-items:center;gap:7px;color:var(--accent);border-radius:8px;padding:9px 12px;font-size:13px;font-weight:700}
    #buscar-version:hover{background:var(--tint)}
    #buscar-version:disabled{cursor:wait}
    @media(max-width:760px){#buscar-version span{display:none}#buscar-version{padding:8px}#switch{justify-content:space-between;gap:4px}}
  `;
  document.head.appendChild(estilo);
  const b=document.createElement('button');
  const normal='Buscar actualizaciones';
  b.type='button';
  b.id='buscar-version';
  b.title=normal;
  b.setAttribute('aria-label',normal);
  b.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11a9 9 0 0 1 15-6l3 3M21 3v5h-5M21 13a9 9 0 0 1-15 6l-3-3M3 21v-5h5"/></svg><span>Buscar actualizaciones</span>';
  b.addEventListener('click',async event=>{
    if(!event.isTrusted || b.disabled)return;
    b.disabled=true;
    b.querySelector('span').textContent='Consultando…';
    try {await ipcRenderer.invoke('cd:buscar');}
    finally {b.disabled=false;b.querySelector('span').textContent=normal;}
  });
  const colocar=()=>{if(!pie.contains(b))pie.appendChild(b)};
  colocar();
  new MutationObserver(colocar).observe(pie,{childList:true});
});
