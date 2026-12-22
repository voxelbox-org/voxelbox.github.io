/* VOXELBOX — voxel theme shell + interactions */
const DISCORD = "https://discord.gg/mpeZ62uEEp";
const GITHUB = "https://github.com/voxel-box";
const STATUS_URL = "https://status.voxelbox.org/api/public/status";
const NEWS_URL = "https://panel.voxelbox.org/vb-status/news.json";
const PORTFOLIO_URL = "https://demos.voxelbox.org/portfolio.json";

const GAME_SERVERS = [{"slug": "palworld", "name": "Paladise", "short": "Paladise", "href": "/palworld-server", "color": "#49b6ff", "type": "Palworld co-op", "desc": "Our cross-platform Palworld community: live leaderboard, base showcase and a friendly Discord."}];
const NAV = [
  { id:"build", label:"What We Build", href:"/#build" },
  { id:"work", label:"Work", href:"/case-studies", children:[
    { id:"case-studies", label:"Case Studies", href:"/case-studies" },
    { id:"demos", label:"Live Demos", href:"https://demos.voxelbox.org", external:true },
    { id:"portfolio", label:"Portfolio", href:"/portfolio" },
    { id:"showcase", label:"Showcase", href:"/showcase" },
  ]},
  { id:"games", label:"Games", href:"/games", children:[
    { id:"games", label:"The Arcade", href:"/games" },
    { id:"play", label:"Play Now", href:"https://games.voxelbox.org", external:true },
    { id:"commonground", label:"CommonGround", href:"https://voxelworld.voxelbox.org", external:true },
    { id:"odyssey", label:"Voxel Odyssey", href:"https://odyssey.voxelbox.org", external:true },
    { id:"signal-lost", label:"Signal Lost", href:"https://games.voxelbox.org/play/signal-lost/", external:true },
    { id:"voxelgram", label:"Voxelgram", href:"https://games.voxelbox.org/play/voxelgram/", external:true },
    { id:"cretaceous", label:"Cretaceous Co.", href:"https://games.voxelbox.org/play/cretaceous-co/", external:true },
    { id:"vbxid", label:"VoxelBox ID", href:"https://id.voxelbox.org", external:true },
  ]},
  { id:"community", label:"Community", href:"/servers", children:[
    { id:"servers", label:"Game Servers", href:"/servers" },
    { id:"paladise", label:"Paladise (Palworld)", href:"https://paladise.org", external:true },
    { id:"status", label:"Live Status", href:"/status" },
    { id:"getting-started", label:"How to Join", href:"/getting-started" },
    { id:"community", label:"Community", href:"/community" },
  ]},
  { id:"about", label:"Studio", href:"/about", children:[
    { id:"about", label:"About", href:"/about" },
    { id:"ai-tools", label:"AI Tools", href:"/ai-tools" },
    { id:"team", label:"Team", href:"/team" },
    { id:"costs", label:"Costs", href:"/costs" },
    { id:"support", label:"Support", href:"/support" },
    { id:"announcements", label:"News", href:"/announcements" },
    { id:"applications", label:"Join Us", href:"/applications" },
  ]},
  { id:"contact", label:"Contact", href:"/contact" },
];
const FOOT = [
  ["Studio", [["About","/about"],["Team","/team"],["Case Studies","/case-studies"],["Portfolio","/portfolio"],["Costs","/costs"],["Contact","/contact"],["Join Us","/applications"]]],
  ["Games", [["The Arcade","/games"],["Play Now","https://games.voxelbox.org",true],["CommonGround","https://voxelworld.voxelbox.org",true],["Voxel Odyssey","https://odyssey.voxelbox.org",true],["Signal Lost","https://games.voxelbox.org/play/signal-lost/",true],["Voxelgram","https://games.voxelbox.org/play/voxelgram/",true],["Cretaceous Co.","https://games.voxelbox.org/play/cretaceous-co/",true],["VoxelBox ID","https://id.voxelbox.org",true]]],
  ["Community", [["Game Servers","/servers"],["Paladise (Palworld)","https://paladise.org",true],["Live Status","/status"],["How to Join","/getting-started"],["Community","/community"],["News","/announcements"],["Showcase","/showcase"]]],
  ["More", [["AI Tools","/ai-tools"],["Live Demos","https://demos.voxelbox.org",true],["Support","/support"],["Partners","/partners"],["Terms","/terms"],["Privacy","/privacy"],["Rules","/rules"]]],
];
const SRV_COLOR = Object.fromEntries(GAME_SERVERS.map((s)=>[s.slug,s.color]));
const SERVER_SLUGS = Object.fromEntries(GAME_SERVERS.map((s)=>[s.name.toLowerCase(),s.slug]));
SERVER_SLUGS["american truck sim"]="american-truck-simulator";
SERVER_SLUGS["garrys mod"]="garrys-mod";
SERVER_SLUGS["sons of the forest"]="sons-of-the-forest";
function gameSlug(name){
  const normalized=String(name||"").toLowerCase();
  const match=Object.entries(SERVER_SLUGS).find(([label])=>normalized.includes(label));
  return match?.[1] || normalized.replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
}
function playerText(n){ return n==null ? "players unavailable" : `${n} player${n===1?"":"s"}`; }
function normalizeStatusPayload(data){
  if(data?.games?.servers){
    const servers=data.games.servers.map((s)=>({ slug:gameSlug(s.name), name:s.name, status:s.online?"running":"offline", players:s.players }));
    return { servers, up:data.games.online ?? servers.filter((s)=>s.status==="running").length, total:data.games.total ?? servers.length, players:data.games.players };
  }
  const servers=(data?.servers||[]).map((s)=>({ slug:s.slug, name:s.name, status:s.status, players:s.players }));
  return { servers, up:data?.up ?? servers.filter((s)=>s.status==="running").length, total:data?.total ?? servers.length, players:servers.reduce((a,s)=>a+(Number.isFinite(s.players)?s.players:0),0) };
}
const THEMES = [
  { id:"voxelbox", label:"Voxelbox", meta:"#020202" },
  { id:"emberforge", label:"Emberforge", meta:"#080504" },
  { id:"prismarine", label:"Prismarine", meta:"#03090a" },
  { id:"amethyst", label:"Amethyst", meta:"#07050d" },
];
const THEME_IDS = new Set(THEMES.map((t)=>t.id));
function themePickerMarkup(){
  const choices = THEMES.map((t)=>`<button class="theme-choice" type="button" data-theme-choice="${t.id}" role="menuitemradio" aria-checked="false"><span class="theme-swatch theme-swatch--${t.id}" aria-hidden="true"></span><span>${t.label}</span></button>`).join("");
  return `<div class="theme-picker" data-theme-picker><button class="theme-trigger" type="button" data-theme-toggle aria-label="Theme" title="Theme"><span class="theme-orbit" aria-hidden="true"></span></button><div class="theme-menu" role="menu" aria-label="Theme">${choices}</div></div>`;
}
function normalizeTheme(id){ return THEME_IDS.has(id) ? id : "voxelbox"; }
function applyTheme(id,{save=true}={}){
  const theme = normalizeTheme(id);
  document.documentElement.dataset.theme = theme;
  if(save){ try{ localStorage.setItem("vb_theme",theme); }catch{} }
  const def = THEMES.find((t)=>t.id===theme) || THEMES[0];
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content",def.meta);
  document.querySelectorAll("[data-theme-choice]").forEach((btn)=>{
    const on = btn.dataset.themeChoice === theme;
    btn.classList.toggle("is-active",on);
    btn.setAttribute("aria-checked",on ? "true" : "false");
  });
}
function applyStoredTheme(){
  let saved="voxelbox";
  try{ saved=localStorage.getItem("vb_theme") || "voxelbox"; }catch{}
  applyTheme(saved,{save:false});
}
function renderThemePickers(){
  document.querySelectorAll("[data-theme-picker-mount]").forEach((mount)=>{ mount.outerHTML = themePickerMarkup(); });
}
function initThemeControls(){
  applyStoredTheme();
  document.querySelectorAll("[data-theme-toggle]").forEach((btn)=>btn.addEventListener("click",(e)=>{
    e.stopPropagation();
    const picker = btn.closest("[data-theme-picker]");
    const open = picker?.classList.contains("is-open");
    document.querySelectorAll("[data-theme-picker].is-open").forEach((p)=>p.classList.remove("is-open"));
    if(picker && !open) picker.classList.add("is-open");
  }));
  document.querySelectorAll("[data-theme-choice]").forEach((btn)=>btn.addEventListener("click",()=>{
    applyTheme(btn.dataset.themeChoice);
    btn.closest("[data-theme-picker]")?.classList.remove("is-open");
  }));
  document.addEventListener("click",()=>document.querySelectorAll("[data-theme-picker].is-open").forEach((p)=>p.classList.remove("is-open")));
  document.addEventListener("keydown",(e)=>{ if(e.key==="Escape") document.querySelectorAll("[data-theme-picker].is-open").forEach((p)=>p.classList.remove("is-open")); });
}

const esc = (s)=>String(s).replace(/[&<>"']/g,(m)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[m]));
function age(iso){ const s=Math.max(0,(Date.now()-new Date(iso).getTime())/1000); if(s<60)return Math.floor(s)+"s"; if(s<3600)return Math.floor(s/60)+"m"; if(s<86400)return Math.floor(s/3600)+"h"; return Math.floor(s/86400)+"d"; }
async function getJSON(u){ const r=await fetch(u,{cache:"no-store"}); if(!r.ok) throw new Error(r.status); return r.json(); }

document.addEventListener("DOMContentLoaded", ()=>{
  applyStoredTheme(); renderShell(); renderThemePickers(); initThemeControls(); initNav(); initReveal(); initFaq();
  initServerStatus(); initNewsFeed(); initStreamers(); initPortfolio();
  initContactForm(); initApplyForm(); initCookies(); setYear();
  initAmbient(); initPush(); initScenes();
});

/* ---------- voxel scene parallax (inner-page hero dioramas) ---------- */
function initScenes(){
  const stages=document.querySelectorAll(".scene-stage[data-tilt]");
  if(!stages.length) return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  stages.forEach((st)=>{
    const g=st.querySelector(".sc-tilt"); if(!g) return;
    let raf=0, nx=0, ny=0;
    const apply=()=>{ raf=0; g.style.transform=`translate(${nx*15}px,${ny*11}px)`; };
    st.addEventListener("pointermove",(e)=>{
      const r=st.getBoundingClientRect();
      nx=(e.clientX-r.left)/r.width-.5; ny=(e.clientY-r.top)/r.height-.5;
      if(!raf) raf=requestAnimationFrame(apply);
    },{passive:true});
    st.addEventListener("pointerleave",()=>{ nx=ny=0; g.style.transform=""; });
  });
}

/* ---------- the living engine (ambient background, all pages) ----------
   Not decoration — telemetry. Every drifting voxel node is one of the real
   game servers; the constellation wires itself together and lights up from
   the live status feed, and the sky shifts with the visitor's local clock.
   The page you're on is a live portrait of the machines running 24/7.        */
function initAmbient(){
  if(document.querySelector('link[href="/atelier-legacy-20260908.css"]')) return;
  // the homepage has the full 3D world; skip there and for reduced motion
  if(document.querySelector("[data-voxel-scene]")) return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cv=document.createElement("canvas");
  cv.setAttribute("aria-hidden","true");
  cv.style.cssText="position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none";
  document.body.appendChild(cv);
  const ctx=cv.getContext("2d"); if(!ctx) return;
  let W=0,H=0,dpr=1;
  const resize=()=>{ dpr=Math.min(devicePixelRatio||1,2); W=innerWidth; H=innerHeight;
    cv.width=W*dpr; cv.height=H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0); };
  resize(); addEventListener("resize",resize,{passive:true});

  const hex2rgb=(h)=>{ const n=parseInt(h.slice(1),16); return [n>>16&255,n>>8&255,n&255]; };
  const lerp=(a,b,k)=>a+(b-a)*k;
  const mix=(a,b,k)=>[Math.round(lerp(a[0],b[0],k)),Math.round(lerp(a[1],b[1],k)),Math.round(lerp(a[2],b[2],k))];

  /* --- the sky knows what time it is: aurora palette drifts through the day.
     keyframes at hours 0 / 6 / 12 / 18, each three orb colours (rgb).       */
  const SKY=[
    { h:0,  o:[[52,84,170],[120,78,205],[38,120,150]] },   // deep night — indigo & cyan
    { h:6,  o:[[255,150,92],[186,140,232],[120,170,255]] }, // dawn — warm bleeding into blue
    { h:12, o:[[255,100,40],[110,220,208],[158,198,255]] },// noon — clear blue & teal
    { h:18, o:[[255,120,92],[185,120,255],[110,122,222]] }, // dusk — ember & violet
  ];
  function skyNow(){
    const d=new Date(), hr=d.getHours()+d.getMinutes()/60;
    let i=0; for(let k=0;k<SKY.length;k++){ if(hr>=SKY[k].h) i=k; }
    const a=SKY[i], b=SKY[(i+1)%SKY.length];
    const span=((b.h-a.h+24)%24)||24, k=((hr-a.h+24)%24)/span;
    return a.o.map((c,j)=>mix(c,b.o[j],k));
  }
  let skyCols=skyNow();
  setInterval(()=>{ skyCols=skyNow(); }, 60000);   // re-tint once a minute

  // aurora orbs — tiny offscreen buffer, GPU-upscaled (cheap + blur-smooth)
  const AW=240, AH=135;
  const aur=document.createElement("canvas"); aur.width=AW; aur.height=AH;
  const actx=aur.getContext("2d");
  const orbs=[
    {x:.80,y:.12,r:.42,a:.14,sp:.21,ph:0,   ci:0},
    {x:.10,y:.78,r:.38,a:.10,sp:.16,ph:2.1, ci:1},
    {x:.45,y:.40,r:.30,a:.08,sp:.12,ph:4.2, ci:2},
  ];
  function drawAurora(t){
    actx.clearRect(0,0,AW,AH);
    orbs.forEach((o)=>{
      const c=skyCols[o.ci], col=`${c[0]},${c[1]},${c[2]}`;
      const ox=(o.x+Math.sin(t*o.sp+o.ph)*.08)*AW;
      const oy=(o.y+Math.cos(t*o.sp*.8+o.ph)*.08)*AH;
      const rr=o.r*AW*(1+Math.sin(t*.5+o.ph)*.08);
      const g=actx.createRadialGradient(ox,oy,0,ox,oy,rr);
      g.addColorStop(0,`rgba(${col},${o.a*(0.8+Math.sin(t*.7+o.ph)*.2)})`);
      g.addColorStop(1,`rgba(${col},0)`);
      actx.fillStyle=g; actx.fillRect(0,0,AW,AH);
    });
  }

  // rising light motes — the ambient dust the constellation floats in
  const NM=Math.min(90,Math.round(innerWidth/14));
  const motes=Array.from({length:NM},()=>({
    x:Math.random(), y:Math.random(),
    r:1.2+Math.random()*2.2, s:(.35+Math.random()*.8)/900,
    a:.22+Math.random()*.32, ph:Math.random()*Math.PI*2, depth:.4+Math.random()*.6 }));

  /* --- the constellation: one node per REAL server. it lights from the live
     status feed, so the background is a working readout, not scenery. --- */
  const SERVERS=[
    ["minecraft",.18,.28],["palworld",.40,.66],["satisfactory",.62,.22],
    ["enshrouded",.82,.56],["american-truck-simulator",.50,.44],
    ["beammp",.26,.80],
  ];
  const nodes=SERVERS.map(([slug,hx,hy],i)=>({
    slug, hx, hy, sx:0, sy:0,
    ph:Math.random()*6.28, sp:.05+Math.random()*.05, amp:.028+Math.random()*.022,
    rot:Math.random()*6.28, vr:(Math.random()-.5)*.006,
    depth:.55+ (i%3)*.18, size:13+(i%3)*4,
    c:hex2rgb(SRV_COLOR[slug]||"#8a86a6"),
    online:true, lit:1 }));                 // lit eases toward online (1) / offline (0)

  // live status → which servers are actually up right now, refreshed 24/7
  function pullStatus(){
    getJSON(STATUS_URL).then((d)=>{
      const map={}; (d.servers||[]).forEach((s)=>map[s.slug]=s.status);
      nodes.forEach((n)=>{ const st=map[n.slug]; if(st!==undefined) n.online=(st==="running"); });
    }).catch(()=>{});
  }
  pullStatus(); setInterval(pullStatus,60000);

  // occasional comet streak
  let streak=null, nextStreak=performance.now()+3000+Math.random()*5000;

  let run=!document.hidden, t=0, last=0;
  const FRAME=1000/30;                        // 30fps is plenty for ambient drift
  document.addEventListener("visibilitychange",()=>{ run=!document.hidden; if(run) loop(); });

  function loop(now){
    if(!run) return;
    requestAnimationFrame(loop);
    if(now && now-last<FRAME) return;
    last=now||0; t+=0.033;
    const sc=(window.scrollY||0);
    ctx.clearRect(0,0,W,H);

    // 1 — sky
    drawAurora(t);
    ctx.imageSmoothingEnabled=true;
    ctx.drawImage(aur,0,0,W,H);

    // 2 — motes
    ctx.fillStyle="#bcd4ff";
    motes.forEach((m)=>{
      m.y-=m.s*m.depth*(H/700+1)*2; m.x+=Math.sin(t*.7+m.ph)*.0004;
      if(m.y<-.01){ m.y=1.01; m.x=Math.random(); }
      const y=(m.y*H - sc*.10*m.depth)%(H+40);
      ctx.globalAlpha=m.a*(0.7+Math.sin(t*1.4+m.ph)*0.3);
      ctx.fillRect(m.x*W, y<-20?y+H+40:y, m.r, m.r);
    });

    // 3 — advance nodes + resolve screen positions
    let onCount=0;
    nodes.forEach((n)=>{
      n.lit += ((n.online?1:0)-n.lit)*0.05;
      if(n.online) onCount++;
      n.rot+=n.vr;
      const dx=Math.sin(t*n.sp+n.ph)*n.amp, dy=Math.cos(t*n.sp*.85+n.ph)*n.amp;
      n.sx=(n.hx+dx)*W;
      n.sy=(n.hy+dy)*H - sc*.06*n.depth;      // gentle scroll parallax
    });

    // 4 — the network: living edges between nearby nodes, brighter the closer
    //     they are and the more alive both ends are. pulses ride the active
    //     links, and the whole mesh beats faster when more servers are up.
    const LINK=Math.min(W,H)*0.42, beat=0.14+onCount*0.03;
    ctx.lineWidth=1;
    for(let i=0;i<nodes.length;i++){
      for(let j=i+1;j<nodes.length;j++){
        const a=nodes[i], b=nodes[j];
        const dx=a.sx-b.sx, dy=a.sy-b.sy, dist=Math.hypot(dx,dy);
        if(dist>LINK) continue;
        const near=1-dist/LINK, live=a.lit*b.lit;
        const edgeA=near*(.05+live*.16);
        if(edgeA<0.004) continue;
        const col=mix(a.c,b.c,.5);
        ctx.strokeStyle=`rgba(${col[0]},${col[1]},${col[2]},${edgeA})`;
        ctx.beginPath(); ctx.moveTo(a.sx,a.sy); ctx.lineTo(b.sx,b.sy); ctx.stroke();
        // energy pulse riding the link (only while both ends are alive)
        if(live>0.35){
          const seed=(i*7+j)*0.137, p=((t*beat+seed)%1);
          const px=lerp(a.sx,b.sx,p), py=lerp(a.sy,b.sy,p);
          const pr=1.4+Math.sin(p*Math.PI)*2.2;
          ctx.globalAlpha=live*near*(.5+Math.sin(p*Math.PI)*.5);
          ctx.fillStyle=`rgb(${col[0]},${col[1]},${col[2]})`;
          ctx.beginPath(); ctx.arc(px,py,pr,0,6.283); ctx.fill();
          ctx.globalAlpha=1;
        }
      }
    }

    // 5 — the nodes themselves: a glow + double wireframe voxel, per server
    nodes.forEach((n)=>{
      const [r,g,b]=n.c, s=n.size*n.depth, breath=0.72+Math.sin(t+n.ph)*0.28;
      const on=n.lit;
      // soft glow — bright when the server's up, embers when it's down
      const gr=ctx.createRadialGradient(n.sx,n.sy,0,n.sx,n.sy,s*2.6);
      gr.addColorStop(0,`rgba(${r},${g},${b},${(.10+on*.28)*breath})`);
      gr.addColorStop(1,`rgba(${r},${g},${b},0)`);
      ctx.fillStyle=gr; ctx.beginPath(); ctx.arc(n.sx,n.sy,s*2.6,0,6.283); ctx.fill();
      // wireframe cube (brand DNA) — desaturates & dims when offline
      ctx.save(); ctx.translate(n.sx,n.sy); ctx.rotate(n.rot);
      const dim=mix([90,100,125],[r,g,b],on);
      ctx.strokeStyle=`rgba(${dim[0]},${dim[1]},${dim[2]},${(.35+on*.5)*breath})`;
      ctx.lineWidth=1.4; ctx.strokeRect(-s/2,-s/2,s,s);
      ctx.globalAlpha=(.35+on*.5)*breath*.55;
      ctx.strokeRect(-s/3.2,-s/3.2,s/1.6,s/1.6);   // inner frame = voxel depth
      ctx.globalAlpha=1;
      // a dead server drops a severed diagonal — you can SEE it's down
      if(on<0.4){
        ctx.strokeStyle=`rgba(120,128,150,${(.5-on)* .9})`;
        ctx.beginPath(); ctx.moveTo(-s/2,-s/2); ctx.lineTo(s/2,s/2); ctx.stroke();
      }
      ctx.restore();
    });

    // 6 — comet streak every few seconds
    const nowMs=performance.now();
    if(!streak && nowMs>nextStreak){
      const fromLeft=Math.random()<.5;
      streak={x:fromLeft?-.05:1.05, y:Math.random()*.5,
        vx:(fromLeft?1:-1)*(.009+Math.random()*.005), vy:.004+Math.random()*.003, life:1};
    }
    if(streak){
      streak.x+=streak.vx*2; streak.y+=streak.vy*2; streak.life-=.024;
      const x=streak.x*W, y=streak.y*H, tx=x-streak.vx*W*14, ty=y-streak.vy*H*14;
      const g=ctx.createLinearGradient(x,y,tx,ty);
      g.addColorStop(0,`rgba(190,215,255,${.8*streak.life})`); g.addColorStop(1,"rgba(190,215,255,0)");
      ctx.strokeStyle=g; ctx.lineWidth=1.6;
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(tx,ty); ctx.stroke();
      if(streak.life<=0 || streak.x<-.1 || streak.x>1.1){ streak=null; nextStreak=nowMs+5000+Math.random()*8000; }
    }

    ctx.globalAlpha=1;
  }
  loop();
}

/* ---------- site notifications (web push) ---------- */
function urlB64(s){
  const pad="=".repeat((4-(s.length%4))%4);
  const b=atob((s+pad).replace(/-/g,"+").replace(/_/g,"/"));
  return Uint8Array.from([...b].map((c)=>c.charCodeAt(0)));
}
function initPush(){
  const box=document.querySelector("[data-push-ui]"); if(!box) return;
  const btn=box.querySelector("[data-push-btn]");
  const st=box.querySelector("[data-push-status]");
  const say=(m,cls)=>{ if(st){ st.textContent=m; st.className="form-status "+(cls||""); } };
  if(!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)){
    if(btn) btn.disabled=true;
    say("this browser doesn't support notifications","err"); return;
  }
  let reg=null;
  const refresh=async()=>{
    const sub=reg ? await reg.pushManager.getSubscription() : null;
    if(sub){ btn.textContent="Turn off notifications"; say("you're signed up — updates will pop up on this device","ok"); }
    else if(Notification.permission==="denied"){ btn.textContent="Turn on notifications"; btn.disabled=true;
      say("notifications are blocked in your browser settings","err"); }
    else { btn.textContent="Turn on notifications"; btn.disabled=false; say(""); }
    return sub;
  };
  navigator.serviceWorker.register("sw.js")
    .then((r)=>{ reg=r; return refresh(); })
    .catch(()=>{ btn.disabled=true; say("couldn't start the notification service","err"); });
  btn.addEventListener("click", async()=>{
    if(!reg) return;
    btn.disabled=true; say("working…","pending");
    try{
      const sub=await reg.pushManager.getSubscription();
      if(sub){
        await fetch("/api/push/unsubscribe",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify({endpoint:sub.endpoint})}).catch(()=>{});
        await sub.unsubscribe();
      }else{
        const j=await getJSON("/api/push/key");
        if(!j.key) throw new Error("no key");
        const s2=await reg.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:urlB64(j.key)});
        const r=await fetch("/api/push/subscribe",{method:"POST",headers:{"Content-Type":"application/json"},
          body:JSON.stringify(s2)});
        if(!r.ok){ await s2.unsubscribe().catch(()=>{}); throw new Error("subscribe failed"); }
      }
    }catch(e){ say(Notification.permission==="denied"
        ? "notifications are blocked in your browser settings"
        : "couldn't sign you up — try again in a moment","err"); }
    btn.disabled=false; await refresh();
  });
}

function renderShell(){
  const page = document.body.dataset.page || "";
  const head = document.querySelector("[data-shell-header]");
  if (head){
    const links = NAV.map((n)=>{
      const active = n.id===page || n.children?.some((c)=>c.id===page);
      if (n.children){
        const sub = n.children.map((c)=>`<a href="${c.href}" class="${c.id===page?"is-active":""}"${c.external?' target="_blank" rel="noopener noreferrer"':""}>${c.label}</a>`).join("");
        return `<div class="nav-group"><a class="nav-link ${active?"is-active":""}" href="${n.href}">${n.label}</a><div class="nav-menu">${sub}</div></div>`;
      }
      return `<a class="nav-link ${active?"is-active":""}" href="${n.href}"${n.external?' target="_blank" rel="noopener noreferrer"':""}>${n.label}</a>`;
    }).join("");
    head.innerHTML = `<header class="site-header"><div class="wrap nav">
      <a class="brand brand--logo" href="/home" aria-label="Voxelbox — home"><span class="atelier-brand"><svg viewBox="0 0 30 32" width="27" height="29" aria-hidden="true"><path d="M15 1 29 9v15L15 32 1 24V9Z" fill="currentColor"/><path d="m2 9 13 8 13-8M15 17v14" stroke="#f2f0e6" stroke-width="1.2"/><path d="m8 5 14 8" stroke="#f2f0e6" stroke-width="1.2"/></svg><span>voxelbox</span></span></a>
      <button class="nav-toggle" aria-label="Menu" aria-expanded="false"><span></span><span></span><span></span></button>
      <nav class="nav-links">${links}<span data-theme-picker-mount></span><a class="btn btn--primary nav-cta" href="/contact">Contact</a></nav>
    </div></header>`;
  }
  const foot = document.querySelector("[data-shell-footer]");
  if (foot){
    const cols = FOOT.map(([t,ls])=>`<div><h4>${t}</h4>${ls.map(([l,h,e])=>`<a href="${h}"${e?' target="_blank" rel="noopener noreferrer"':""}>${l}</a>`).join("")}</div>`).join("");
    foot.innerHTML = `<footer class="foot"><div class="wrap">
      <div class="foot-grid">
        <div class="foot-brand"><a class="brand brand--logo" href="/home" aria-label="Voxelbox — home"><span class="atelier-brand"><svg viewBox="0 0 30 32" width="27" height="29" aria-hidden="true"><path d="M15 1 29 9v15L15 32 1 24V9Z" fill="currentColor"/><path d="m2 9 13 8 13-8M15 17v14" stroke="#f2f0e6" stroke-width="1.2"/><path d="m8 5 14 8" stroke="#f2f0e6" stroke-width="1.2"/></svg><span>voxelbox</span></span></a>
          <p>A digital studio building websites, AI systems, automation, and infrastructure — and running them long after launch. We also host free community game worlds on our own hardware.</p>
          <div class="pills"><span class="pill">Websites</span><span class="pill">AI Systems</span><span class="pill">Automation</span><span class="pill">Game Infra</span></div></div>
        ${cols}
      </div>
      <div class="foot-bottom"><span>© <span data-year></span> Voxelbox — built like a system.</span><span>Designed &amp; engineered in-house.</span></div>
    </div></footer>`;
  }
}

function initNav(){
  const t=document.querySelector(".nav-toggle");
  const setNavOpen=(open)=>{
    document.body.classList.toggle("nav-open",open);
    if(t) t.setAttribute("aria-expanded",open?"true":"false");
  };
  if(t) t.addEventListener("click",()=>setNavOpen(!document.body.classList.contains("nav-open")));
  document.querySelectorAll(".nav-links a, .hud-nav a").forEach((a)=>a.addEventListener("click",()=>setNavOpen(false)));
  document.querySelectorAll(".nav-group").forEach((g)=>{
    g.querySelector(".nav-link")?.addEventListener("click",(e)=>{ if(innerWidth<=900){ e.preventDefault(); g.classList.toggle("is-open"); }});
  });
}

function initReveal(){
  const items=document.querySelectorAll("[data-reveal]");
  if(!items.length) return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches){ items.forEach((el)=>el.classList.add("vis")); return; }
  items.forEach((el)=>{ if(el.dataset.delay) el.style.setProperty("--d",el.dataset.delay); });
  const io=new IntersectionObserver((es)=>es.forEach((e)=>{ if(e.isIntersecting){ e.target.classList.add("vis"); io.unobserve(e.target);} }),{threshold:.12});
  items.forEach((el)=>io.observe(el));
}

function initPortfolio(){
  const grid=document.querySelector("[data-portfolio-grid]");
  if(!grid) return;
  const reveal=(root)=>root.querySelectorAll("[data-reveal]").forEach((el,i)=>{
    if(el.dataset.delay) el.style.setProperty("--d",el.dataset.delay);
    setTimeout(()=>el.classList.add("vis"), 60+i*55);
  });
  getJSON(PORTFOLIO_URL).then((d)=>{
    const sites=(d.sites||[]).slice().sort((a,b)=>String(b.updated||"").localeCompare(String(a.updated||"")));
    const cnt=document.querySelector("[data-portfolio-count]"); if(cnt) cnt.textContent=sites.length;
    if(!sites.length){
      grid.innerHTML=`<div class="card"><h3>Coming soon</h3><p class="muted">The first demos are being built — check back shortly.</p></div>`;
      return;
    }
    grid.innerHTML=sites.map((s,i)=>`
      <a class="card" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" data-reveal data-delay="${(i%3)*0.06}s" style="display:block">
        <span class="pill" style="margin-bottom:10px;display:inline-block">${esc(s.kind||"site")}</span>
        <h3>${esc(s.title||s.slug)}</h3>
        <p class="muted" style="margin-top:8px">${esc(s.description||"")}</p>
        ${(s.tags&&s.tags.length)?`<div class="pills" style="margin-top:14px">${s.tags.map((t)=>`<span class="pill">${esc(t)}</span>`).join("")}</div>`:""}
        <div class="btn btn--ghost" style="margin-top:16px">Open live site →</div>
      </a>`).join("");
    reveal(grid);
  }).catch(()=>{
    grid.innerHTML=`<div class="card"><h3>Portfolio unavailable</h3><p class="muted">Couldn't reach the live feed right now — please try again in a moment.</p></div>`;
  });
}

function initServerStatus(){
  const grid=document.querySelector("[data-srv-grid]");
  const worlds=document.querySelectorAll("[data-worlds-count]");
  const totalPlayers=document.querySelectorAll("[data-players-count]");
  const applyLive=(data)=>{
    const live=normalizeStatusPayload(data);
    const ordered=GAME_SERVERS.map((cfg)=>live.servers.find((s)=>s.slug===cfg.slug) || {slug:cfg.slug,name:cfg.name,status:"unknown",players:null});
    const pal=window.__paladiseLive; if(pal&&Number.isFinite(pal.players)) ordered.forEach((s)=>{ if(s.slug==="palworld"&&s.players==null) s.players=pal.players; });
    if(grid){
      grid.innerHTML=ordered.map((s)=>{
        const cfg=GAME_SERVERS.find((g)=>g.slug===s.slug) || s;
        const on=s.status==="running";
        const offline=s.status==="offline";
        const col=cfg.color || SRV_COLOR[s.slug] || "#8a86a6";
        const state=on?"online":(offline?"offline":"not reporting");
        return `<div class="srv ${on?"is-up":offline?"is-down":""}">
          <span class="srv-cube" style="background:${col}"></span>
          <div><div class="srv-name">${esc(cfg.name||s.name)}</div><div class="srv-state ${on?"up":offline?"down":"warn"}">${state} · ${playerText(s.players)}</div></div>
          <span class="pulse"></span></div>`;
      }).join("");
    }
    worlds.forEach((el)=>{ el.textContent=`${Number.isFinite(live.up)?live.up:"—"}/${Number.isFinite(live.total)?live.total:"—"}`; });
    const knownPlayers=ordered.filter((s)=>Number.isFinite(s.players));
    totalPlayers.forEach((el)=>{ el.textContent=Number.isFinite(live.players) ? live.players : (knownPlayers.length ? knownPlayers.reduce((a,s)=>a+s.players,0) : "—"); });
    ordered.forEach((s)=>{
      const on=s.status==="running";
      const offline=s.status==="offline";
      document.querySelectorAll(`[data-server-status="${s.slug}"]`).forEach((el)=>{
        el.textContent=on?"online":(offline?"offline":"not reporting");
        el.classList.toggle("up",on); el.classList.toggle("down",offline); el.classList.toggle("warn",!on&&!offline);
      });
      document.querySelectorAll(`[data-server-players="${s.slug}"]`).forEach((el)=>{ el.textContent=playerText(s.players); });
    });
  };
  const markUnavailable=()=>{
    worlds.forEach((el)=>el.textContent="unavailable");
    totalPlayers.forEach((el)=>el.textContent="—");
    document.querySelectorAll("[data-server-status]").forEach((el)=>{ el.textContent="unavailable"; el.classList.add("warn"); });
    document.querySelectorAll("[data-server-players]").forEach((el)=>{ el.textContent="players unavailable"; });
  };
  getJSON(STATUS_URL).then(applyLive).catch(markUnavailable);
  setInterval(()=>getJSON(STATUS_URL).then(applyLive).catch(()=>{}),30000);
}

function initNewsFeed(){
  const feed=document.querySelector("[data-bot]");
  if(!feed) return;
  const ico={up:"▲",down:"▼",warn:"!",info:"◆"};
  const render=(data)=>{
    const items=(data.items||[]).slice(0,14);
    if(!items.length){ feed.innerHTML=`<div class="bot-line"><span class="muted">voxelbot is watching the servers…</span></div>`; return; }
    feed.innerHTML=items.map((it)=>`<div class="bot-line">
      <span class="bot-ic ${esc(it.level||"info")}">${ico[it.level]||"◆"}</span>
      <span class="bot-txt">${esc(it.text)}</span>
      <span class="bot-time">${it.at?age(it.at):""}</span></div>`).join("");
  };
  getJSON(NEWS_URL).then(render).catch(()=>{ feed.innerHTML=`<div class="bot-line"><span class="muted">voxelbot offline — feed resumes shortly.</span></div>`; });
  setInterval(()=>getJSON(NEWS_URL).then(render).catch(()=>{}),30000);
}

function initFaq(){
  document.querySelectorAll(".faq-item").forEach((item,i)=>{
    const t=item.querySelector(".faq-q"); if(!t) return;
    if(i===0) item.classList.add("open");
    t.addEventListener("click",()=>item.classList.toggle("open"));
  });
}

const streamers=[
  {name:"Tyler Moose Live",channel:"tylermooselive",role:"Community Streamer"},
  {name:"Howe Randome",channel:"howe_randome",role:"Featured Creator"},
  {name:"qqvirtue",channel:"qqvirtue",role:"Rising Streamer"},
];
function initStreamers(){
  const grid=document.querySelector("[data-streamer-grid]"); if(!grid) return;
  const state=streamers.map((s)=>({...s,live:false,checked:false}));
  const render=()=>{
    const ord=[...state].sort((a,b)=>Number(b.live)-Number(a.live));
    grid.innerHTML=ord.map((s)=>{
      const badge=s.live?'<span class="srv-state up">● live now</span>':s.checked?'<span class="srv-state down">○ offline</span>':'<span class="srv-state warn">… checking</span>';
      return `<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><span class="pill">@${s.channel}</span>${badge}</div>
        <h3>${s.name}</h3><p class="muted" style="margin:6px 0 12px">${s.role}</p>
        <a class="btn ${s.live?"btn--primary":"btn--ghost"}" href="https://twitch.tv/${s.channel}" target="_blank" rel="noopener noreferrer">${s.live?"Watch Live":"Visit Channel"}</a></div>`;
    }).join("");
  };
  render();
  state.forEach((s)=>{ const img=new Image(); img.referrerPolicy="no-referrer";
    img.onload=()=>{s.live=true;s.checked=true;render();}; img.onerror=()=>{s.checked=true;render();};
    img.src=`https://static-cdn.jtvnw.net/previews-ttv/live_user_${s.channel}-640x360.jpg?cb=${Date.now()}`; });
}

function formErr(code,err){
  if(code===429||err==="rate_limited") return "too many messages right now — try later or use Discord.";
  if(err==="missing_fields") return "please fill in the required fields.";
  if(err==="bad_email") return "that email doesn't look right.";
  if(err==="too_long") return "that's a bit long — trim it down.";
  return "couldn't send right now — reach us on Discord instead.";
}
function wireForm(sel,url,fields){
  const form=document.querySelector(sel); if(!form) return;
  const status=form.querySelector(".form-status");
  const btn=form.querySelector('button[type="submit"]');
  const val=(n)=>(form.querySelector(`[name="${n}"]`)?.value||"");
  form.addEventListener("submit",async(e)=>{
    e.preventDefault(); status.className="form-status pending"; status.textContent="sending…"; btn.disabled=true;
    const payload={}; fields.forEach((f)=>payload[f]=val(f)); payload.company=val("company");
    try{
      const r=await fetch(url,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      let j={}; try{j=await r.json();}catch{}
      if(r.ok&&j.ok){ status.className="form-status ok"; status.textContent=form.dataset.ok||"sent — thanks!"; form.reset(); }
      else{ status.className="form-status err"; status.textContent=formErr(r.status,j.error); }
    }catch{ status.className="form-status err"; status.textContent="connection error — reach us on Discord instead."; }
    finally{ btn.disabled=false; }
  });
}
function initContactForm(){ wireForm("[data-contact-form]","https://demos.voxelbox.org/api/lead",["name","email","message"]); }
function initApplyForm(){ wireForm("[data-apply-form]","https://demos.voxelbox.org/api/lead",["name","email","role","age","experience","message"]); }

function initCookies(){
  if(localStorage.getItem("vb_cookie_consent")) return;
  const bar=document.createElement("div"); bar.className="cookie";
  bar.innerHTML=`<div class="cookie-in"><p>🍪 Voxelbox uses only essential cookies for basic site function — no ads, no third-party tracking. <a href="privacy.html">Privacy</a></p>
    <div class="cookie-actions"><button class="btn btn--primary" data-cookie="accept">Accept</button><button class="btn btn--ghost" data-cookie="decline">Decline</button></div></div>`;
  document.body.appendChild(bar);
  requestAnimationFrame(()=>bar.classList.add("show"));
  bar.addEventListener("click",(e)=>{ const c=e.target?.dataset?.cookie; if(!c) return;
    try{localStorage.setItem("vb_cookie_consent",c);}catch{} bar.classList.remove("show"); setTimeout(()=>bar.remove(),300); });
}
function setYear(){ document.querySelectorAll("[data-year]").forEach((n)=>n.textContent=new Date().getFullYear()); }
