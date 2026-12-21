// Small voxel models are projected once per lighting change. The sky moves
// their layers at different speeds while the page scrolls between landmarks.
function model(build, night) {
  const blocks = new Map();
  const put = (x, y, z, color) => blocks.set([x,y,z].join(), { x, y, z, color });
  build(put);
  const units = [...blocks.values()].sort((a,b) => a.x+a.y+a.z - b.x-b.y-b.z);
  const raster = document.createElement('canvas');
  raster.width = 544;
  raster.height = 480;
  const ctx = raster.getContext('2d');
  ctx.translate(272, 245);
  ctx.scale(10, 10);
  ctx.lineWidth = .065;
  const face = (points, color, brightness) => {
    const tint = night ? [.38, .46, .61] : [1,1,1];
    const rgb = [16,8,0].map((shift,i) => ((color >> shift) & 255) * brightness * tint[i]);
    ctx.fillStyle = ctx.strokeStyle = 'rgb(' + rgb.join(',') + ')';
    ctx.beginPath();
    for (const [x,y,z] of points) ctx.lineTo(.86*(x-y), .38*(x+y) - z);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };
  for (const { x, y, z, color } of units) {
    const solid = (a,b,c) => blocks.has([x+a,y+b,z+c].join());
    const u=x+1, v=y+1, w=z+1;
    if (!solid(0,1,0)) face([[x,v,z],[u,v,z],[u,v,w],[x,v,w]],color, solid(0,1,-1) ? .78 : .91);
    if (!solid(1,0,0)) face([[u,y,z],[u,v,z],[u,v,w],[u,y,w]],color, solid(1,0,-1) ? .59 : .73);
    if (!solid(0,0,1)) face([[x,y,w],[u,y,w],[u,v,w],[x,v,w]],color,
      solid(-1,0,1) || solid(0,-1,1) ? .89 : 1.08);
  }
  return raster;
}

function cloud(put) {
  for (let x=-10; x<=10; x++) {
    for (let y=-9; y<=9; y++) {
      const h = Math.max(...[[-5,4,4],[0,-1,6],[6,-5,3],[4,1,3]].map(([a,b,r]) =>
        r*r - (x-a)**2 - (y-b)**2));
      if (h <= 0) continue;
      for (let z=0; z<Math.sqrt(h)*.77; z++) put(x,y,z,0xffffff);
    }
  }
}

function ridge(put) {
  for (let x=-5;x<=5;x++) for (let y=-5;y<=5;y++) {
    const depth = 5.6 - Math.hypot(x,y) + Math.sin(4*x+y);
    if (depth < 0) continue;
    for (let z=0; z<=depth*1.34; z++) {
      put(x,y,-z, !z ? ((x+y)%3 ? 0x9ec447 : 0xadcf5e) : z<3 ? 0xb27950 : 0x716763);
    }
  }
  for (const [x,y,h] of [[-2,1,9],[1,-2,6],[2,2,4]]) {
    for (let z=1;z<=h;z++) {
      if (z<=2) { put(x,y,z,0x794830); continue; }
      const r = Math.floor((h-z+z%2)/3);
      for (let a=-r;a<=r;a++) for (let b=-r;b<=r;b++)
        put(x+a,y+b,z,z%2 ? 0x27704a : 0x1b573a);
    }
  }
}

function balloon(put) {
  for (let z=-5; z<11; z++) {
    const r = Math.max(1, Math.round(Math.sqrt(1 - ((z-3)/8)**2) * 6));
    for (let x=-r; x<=r; x++) for (let y=-r; y<=r; y++) {
      if (Math.hypot(x,y)>r+.3) continue;
      const cream = Math.cos(6*Math.atan2(x,y)) > 0 && z > -4 && z<9;
      put(x,y,z,cream ? 0xffefc3 : 0xfc632d);
    }
  }
  for (let z=-9; z<-5; z++) {
    for (const x of [-1,1]) for (const y of [-1,1]) put(x,y,z,0x935d35);
  }
  for (let x=-1;x<=1;x++) for (let y=-1;y<=1;y++)
    for (const z of [-10,-9]) put(x,y,z,0xb87937);
}

// One transparent layer follows the active scene. Coordinates are in the
// same 7:5 frame as .stage, including the margin around the artwork.
function sceneLights() {
  const layer = document.createElement('canvas');
  layer.setAttribute('aria-hidden', 'true');
  layer.className = 'scene-lights';
  layer.width = 980;
  layer.height = 700;
  const ctx = layer.getContext('2d');
  const gold = '#ffba50';
  const aqua = '#50faff';
  ctx.scale(2.8, 2.8);

  return (stop, id, time, night) => {
    if (!stop) return;
    if (layer.parentElement !== stop) stop.append(layer);
    ctx.clearRect(0, 0, 350, 250);
    function light(x, y, radius, color) {
      const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, color);
      glow.addColorStop(1, color + '00');
      ctx.globalAlpha = (night ? .56 : .29) + .09 * Math.sin(time * 2 + y);
      ctx.fillStyle = glow;
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    }
    function glint(x, y, color, n) {
      const pulse = Math.max(0, Math.sin(time * 2.5 + n));
      const size = 1 + 2 * pulse;
      ctx.globalAlpha = .16 + .84 * pulse;
      ctx.fillStyle = color;
      ctx.fillRect(x - size, y - .65, size * 2, 1.3);
      ctx.fillRect(x - .65, y - size, 1.3, size * 2);
    }
    function water(x, y, width, length) {
      for (let i = 0; i < 23; i++) {
        const f = (time * (.78 + i % 4 * .09) + i * .618) % 1;
        const px = x + ((i * .457) % 1 - .5) * width * (1 + f * f);
        const py = y + (.38 * f + .62 * f * f) * length;
        ctx.globalAlpha = .78 * Math.sin(f * Math.PI);
        ctx.fillStyle = i % 3 ? '#e2ffff' : '#00bce2';
        ctx.fillRect(px, py, 1.8, f > .72 ? 2.2 : 2 + f * 6);
      }
      glint(x + 3, y + 6, '#ffffff', 1);
      glint(x - width * .38, y + length * .54, '#ecffff', 4);
    }
    switch (id) {
      case 'studio-island':
        water(74, 143, 29, 100);
        light(186, 95, 29, gold);
        break;
      case 'automation-lab':
        water(281, 143, 14, 74);
        light(178, 107, 23, aqua);
        glint(187, 42, '#ecffff', 0);
        break;
      case 'arcade':
        water(101, 159, 25, 80);
        light(166, 113, 13, gold);
        light(209, 115, 13, gold);
        break;
      case 'design-loft':
        light(166, 91, 40, gold);
        glint(94, 125, '#fffbc1', 2);
        break;
      case 'workshop':
        light(173, 125, 19, '#ff8828');
        glint(173 + 7 * Math.sin(time * 2), 126, '#ffffcd', 1);
        break;
      case 'control-room':
        light(174, 136, 32, aqua);
        for (let i = 0; i < 8; i++) {
          const phase = time + i * Math.PI / 4;
          glint(174 + Math.sin(phase) * 25, 150 + Math.cos(phase) * 8, '#caffff', i);
        }
        break;
      case 'observatory':
        light(112, 64, 23, '#50baff');
        glint(114, 63, '#cfffff', 3);
        glint(88, 126, '#ffffff', 1);
        glint(261, 123, '#ffffff', 4);
        break;
      case 'courtyard':
        water(177, 113, 26, 39);
        light(176, 144, 26, aqua);
        light(127, 94, 17, gold);
        break;
      case 'arcade-hall':
        light(270, 125, 35, '#db55ff');
        light(115, 75, 28, gold);
        for (let i = 0; i < 16; i++) {
          const f = (i / 16 + time * .24) % 1;
          const a = f * Math.PI * 4 + time;
          glint(270 + 16 * f * Math.cos(a), 125 + 27 * f * Math.sin(a), '#ffdbff', i);
        }
    }
  };
}

export function mountSky(canvas) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  let width, height, models, night, playing, progress=0, tick=0, frame, then=0;
  let aimX=0, aimY=0, panX=0, panY=0;
  const box = canvas.parentElement;
  const lights = sceneLights();
  let stop, scene;
  box.addEventListener('pointermove', e => {
    if (!playing || e.pointerType !== 'mouse') return;
    const rect = canvas.getBoundingClientRect();
    aimX = e.clientX / rect.width - .5;
    aimY = (e.clientY - rect.top) / rect.height - .5;
  });
  box.addEventListener('pointerleave', () => { aimX=aimY=0; });

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(width*dpr);
    canvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    paint();
  }

  function paint() {
    if (!width || !models) return;
    ctx.clearRect(0,0,width,height);
    const narrow = width < 761;
    const scale = Math.min(width/1200, height/760, 1.3);
    const clock = tick * .001;
    lights(stop, scene, clock, night);
    const t = Math.sin(progress * Math.PI);
    const fly = Math.abs(t);
    const draw = (sprite,x,y,size,opacity,depth,seed=0) => {
      const s = size * scale;
      const dx = (x - t * .14 * depth)*width + depth*(Math.sin(clock*.24+seed)*14 + panX*36);
      const dy = (y - fly * .15 * depth)*height + depth*(Math.cos(clock*.52+seed)*6 + panY*26);
      ctx.globalAlpha = opacity;
      ctx.drawImage(sprite, dx-27.2*s, dy-24.5*s, 54.4*s, 48*s);
    };
    if (night) {
      for (let n=1;n<=100;n++) {
        const x = ((n*.618 + progress*.08)%1)*width;
        const y = ((n*.457 + (n%5)*.14)%1)*height;
        if (narrow ? y < height*.44 : x < width*.46 && y>height*.16 && y<height*.77) continue;
        ctx.fillStyle = '#fff5bd';
        ctx.globalAlpha = .5 + .38*Math.sin(n*2 + clock*1.5);
        const r = n%9 ? 1.5 : 3;
        ctx.fillRect(x, y, r, r);
        if (r===3) {
          ctx.fillRect(x-2,y+1,7,1);
          ctx.fillRect(x+1,y-2,1,7);
        }
      }
    }
    const [mist, rock, ship] = models;
    if (narrow) {
      draw(mist,.96,.46,18,.48,.6);
      draw(mist,.04,.73,15,.57,1,1);
      draw(rock,.98,.77,10,.52,1.2);
      draw(ship,.89,.43,6,.92,.9,2);
    } else {
      draw(mist,.49,.18,10,.46,.62);
      draw(mist,.92,.09,14,.34,.48,4);
      draw(mist,1.025,.61,17,.5,1.3);
      draw(mist,.37,.81,12,.36,.55,3);
      draw(rock,.986,.37,5,.48,.68,2);
      draw(rock,.45,.72,3.8,.45,.89,1);
      draw(ship,.571,.113,3.25,.9,.96,4);
      draw(mist,.91,.803,11,.36,.91,6);
    }
    // A nearer bank of clouds passes between destinations.
    if (fly>.01) {
      draw(mist,.70,.73,22,fly*.7,2.2);
      draw(mist,.96,.84,19,fly*.84,1.9,3);
      draw(rock,.85,.52,7,fly*.7,.8);
    }
    ctx.globalAlpha = 1;
  }

  function loop(now) {
    frame = 0;
    if (!playing || document.hidden) return;
    if (now - then >= 40) {
      tick += Math.min(70, now - then);
      then = now;
      panX += (aimX-panX)*.18;
      panY += (aimY-panY)*.18;
      paint();
    }
    frame = requestAnimationFrame(loop);
  }
  document.addEventListener('visibilitychange', () => {
    if (playing && !frame && !document.hidden) frame = requestAnimationFrame(loop);
  });
  new ResizeObserver(resize).observe(box);
  resize();
  return {
    move(value, dark, run, active, id) {
      stop = active;
      scene = id;
      if (dark !== night) {
        night = dark;
        models = [cloud, ridge, balloon].map(build => model(build, dark));
      }
      progress = value;
      playing = run;
      if (playing && !frame) frame = requestAnimationFrame(loop);
      paint();
    }
  };
}
