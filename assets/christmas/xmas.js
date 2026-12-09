/* Targetyan Christmas theme: snowfall, string lights, background music. */
(()=>{
const doc=document,root=doc.documentElement;
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const ar=root.lang==='ar';
const S=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v);}catch(e){return null;}};
const SS=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v);}catch(e){return null;}};
const NS='http://www.w3.org/2000/svg';

/* ---------- string lights ---------- */
const lights=doc.createElement('div');lights.className='xm-lights';lights.setAttribute('aria-hidden','true');
doc.body.appendChild(lights);
const COLORS=['#FF4F5E','#FFC857','#2FD18A','#5BF2E3'];
function drawLights(){
  const w=innerWidth,swag=w<700?90:140,n=Math.ceil(w/swag),sw=w/n,sag=w<700?9:12;
  const svg=doc.createElementNS(NS,'svg');svg.setAttribute('viewBox',`0 0 ${w} 34`);svg.setAttribute('preserveAspectRatio','none');
  let d=`M0 0`,bulbs='';
  for(let i=0;i<n;i++){
    const x0=i*sw,x1=x0+sw,cx=x0+sw/2;d+=` Q${cx} ${sag*2} ${x1} 0`;
    for(let j=1;j<=2;j++){ // two bulbs per swag, placed on the curve
      const t=j/3,x=(1-t)*(1-t)*x0+2*(1-t)*t*cx+t*t*x1,y=2*(1-t)*t*sag*2;
      const c=COLORS[(i*2+j)%COLORS.length];
      bulbs+=`<g class="xm-bulb" style="color:${c};animation-delay:${(((i*2+j)*0.37)%2.4).toFixed(2)}s">`+
        `<rect x="${(x-1.5).toFixed(1)}" y="${y.toFixed(1)}" width="3" height="4" rx="1" fill="#2a2f4a"/>`+
        `<circle cx="${x.toFixed(1)}" cy="${(y+8).toFixed(1)}" r="4" fill="${c}"/></g>`;
    }
  }
  svg.innerHTML=`<path class="xm-wire" d="${d}"/>${bulbs}`;
  lights.replaceChildren(svg);
}
drawLights();let rt;addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(drawLights,200);});

/* ---------- snow drift on the hero ---------- */
const hero=doc.querySelector('.hero');
if(hero){
  const d=doc.createElement('div');d.className='xm-drift';d.setAttribute('aria-hidden','true');
  d.innerHTML='<svg viewBox="0 0 1440 46" preserveAspectRatio="none"><defs><linearGradient id="xmg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EAF3FF"/><stop offset="1" stop-color="#BFD3F2"/></linearGradient></defs>'+
  '<path fill="url(#xmg)" d="M0 46V30C60 14 120 12 190 24s130 18 210 6S540 6 640 16s170 24 260 14 150-22 240-14 190 20 300 0V46Z"/></svg>';
  hero.appendChild(d);
}

/* ---------- snowfall ---------- */
if(!reduce){
  const cv=doc.createElement('canvas');cv.id='xm-snow';cv.setAttribute('aria-hidden','true');doc.body.appendChild(cv);
  const ctx=cv.getContext('2d');let W=0,H=0,dpr=1,flakes=[],raf=0,last=0;
  const make=(init)=>{const z=Math.random();return{x:Math.random()*W,y:init?Math.random()*H:-10,r:.8+z*2.6,v:18+z*46,a:.35+z*.55,ph:Math.random()*6.28,sw:6+z*16};};
  function size(){
    dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    const n=Math.round(Math.min(130,Math.max(45,W/12)));
    while(flakes.length<n)flakes.push(make(true));flakes.length=n;
  }
  function frame(t){
    const dt=Math.min((t-last)/1000||0,.05);last=t;ctx.clearRect(0,0,W,H);ctx.fillStyle='#fff';
    for(const f of flakes){
      f.y+=f.v*dt;f.ph+=dt*.8;f.x+=Math.sin(f.ph)*f.sw*dt;
      if(f.y>H+10||f.x<-20||f.x>W+20){Object.assign(f,make(false));}
      ctx.globalAlpha=f.a;ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.283);ctx.fill();
    }
    raf=requestAnimationFrame(frame);
  }
  const start=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(frame);}};
  const stop=()=>{cancelAnimationFrame(raf);raf=0;};
  size();start();addEventListener('resize',size);
  doc.addEventListener('visibilitychange',()=>doc.hidden?stop():start());
}

/* ---------- music ---------- */
const SRC='assets/christmas/jingle-bells.mp3',VOL=.3;
const audio=new Audio(SRC);audio.loop=true;audio.preload='auto';audio.volume=0;
const btn=doc.createElement('button');btn.type='button';btn.className='xm-music';
const L=ar?{on:'إيقاف الموسيقى',off:'تشغيل موسيقى الكريسماس',tip:'شغّل الموسيقى'}:{on:'Mute music',off:'Play Christmas music',tip:'Play Christmas music'};
btn.innerHTML='<span class="xm-ico"><svg class="xm-note" viewBox="0 0 24 24"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>'+
  '<span class="xm-eq" aria-hidden="true"><b></b><b></b><b></b><b></b></span></span><span class="xm-lab">'+L.tip+'</span>';
btn.setAttribute('aria-pressed','false');btn.setAttribute('aria-label',L.off);
doc.body.appendChild(btn);

let want=S('tgXmasMusic')!=='off';   // default: on, until the visitor mutes it
let fade=0;
function ramp(to,ms,done){
  cancelAnimationFrame(fade);const from=audio.volume,t0=performance.now();
  const step=n=>{const k=Math.min((n-t0)/ms,1);audio.volume=Math.max(0,Math.min(1,from+(to-from)*k));
    if(k<1)fade=requestAnimationFrame(step);else if(done)done();};fade=requestAnimationFrame(step);
}
function ui(){const p=!audio.paused;btn.classList.toggle('playing',p);btn.setAttribute('aria-pressed',String(p));btn.setAttribute('aria-label',p?L.on:L.off);}
function play(){
  const t=parseFloat(SS('tgXmasT'));if(isFinite(t)&&t>0&&!audio.currentTime){try{audio.currentTime=t;}catch(e){}}
  return audio.play().then(()=>{btn.classList.remove('hint');ramp(VOL,1600);ui();return true;}).catch(()=>{ui();return false;});
}
function pause(){ramp(0,350,()=>{audio.pause();ui();});}

btn.addEventListener('click',()=>{
  if(audio.paused){want=true;S('tgXmasMusic','on');play();}
  else{want=false;S('tgXmasMusic','off');pause();}
});

// Browsers block sound until the visitor interacts, so try now (works when they already
// engaged with the site), and otherwise start on their first tap / click / key press.
const firstGesture=e=>{
  if(btn.contains(e.target))return;
  if(want&&audio.paused)play();
  off();
};
const evs=['pointerdown','keydown','touchend'];
const off=()=>evs.forEach(ev=>doc.removeEventListener(ev,firstGesture,true));
evs.forEach(ev=>doc.addEventListener(ev,firstGesture,true));
if(want){play().then(ok=>{if(ok)off();else btn.classList.add('hint');});}
else ui();

// keep the song going across pages, and be quiet in background tabs
let wasPlaying=false;
setInterval(()=>{if(!audio.paused)SS('tgXmasT',String(audio.currentTime));},1000);
addEventListener('pagehide',()=>{if(audio.currentTime)SS('tgXmasT',String(audio.currentTime));});
doc.addEventListener('visibilitychange',()=>{
  if(doc.hidden){wasPlaying=!audio.paused;if(wasPlaying)audio.pause();}
  else if(wasPlaying&&want){audio.play().then(()=>{ramp(VOL,800);ui();}).catch(()=>{});}
  ui();
});
audio.addEventListener('pause',ui);audio.addEventListener('play',ui);
})();
