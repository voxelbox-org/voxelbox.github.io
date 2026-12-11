const sculpture = document.querySelector('.fh-sculpture');
const canvas = document.getElementById('possibility-canvas');
const replay = document.querySelector('.fh-replay');
const motion = matchMedia('(prefers-reduced-motion: reduce)');

if (sculpture && canvas && replay) {
  const context = canvas.getContext('2d');

  if (context) {
    const frames = [];
    const range = 4.5;
    for (let x = -range; x <= range; x++) {
      for (let y = -range; y <= range; y++) {
        for (let z = -range; z <= range; z++) {
          const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)];
          const edges = [ax, ay, az].filter(value => value === range).length;
          const hash = hashCell(x, y, z);
          const ring = (edges > 1 && hash > .10)
            || (ay === range && ax + az > 6.5 && hash > .20)
            || (az === range && ay + ax > 7.5 && hash > .32)
            || (ax === range && ay + az > 7.5 && hash > .30);
          const inner = ax < 2 && ay < 2 && az < 2;
          const bridge = ay < 1 && (ax === range || az === range) && ax + az > 6.5 && hash > .38;

          if (ring || inner || bridge) {
            frames.push({
              point: [x, y, z],
              tint: inner ? 'ember' : x + z < -2 && hash < .56 ? 'lilac' : 'copper',
              mote: false,
              hash
            });
          }
        }
      }
    }

    const motePositions = [
      [-6.4,3,-3.7],[-5.7,6.1,2.3],[-4.6,-4.8,4],[-6.5,-2.3,-5.9],
      [-3.7,5.5,5.8],[-2.8,6.4,-3],[1.7,6,4.3],[2.7,-6.3,4.7],
      [4.9,4.1,6.5],[5.7,-.8,4.6],[6.4,-2.7,-.6],[6.7,2.8,-3],
      [6.1,5,-6.3],[5,-5.8,-5],[1.6,-3.5,-6.5],[-1.7,-6.8,-4.8]
    ];
    motePositions.forEach((point, index) => {
      frames.push({ point, tint: index % 4 === 0 ? 'lilac' : 'copper', mote: true, hash: hashCell(...point) });
    });

    const faceNormals = [[-1,0,0],[1,0,0],[0,-1,0],[0,1,0],[0,0,-1],[0,0,1]];
    const faceCorners = [[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3],[0,2,3,1],[4,5,7,6]];
    const lighting = [.78,.67,.49,1.3,.81,.96];
    const materials = {
      copper: [16,88,51],
      ember: [24,95,63],
      lilac: [266,62,65]
    };
    function hashCell(x, y, z) {
      const value = Math.sin(x * 18.17 + y * 43.679 + z * 63.71) * 8217.8619;
      return value - Math.floor(value);
    }

    function render(progress) {
      const yaw = -.72 + (1 - progress) * .32;
      const pitch = -.53 + (1 - progress) * .10;
      const cy = Math.cos(yaw);
      const sy = Math.sin(yaw);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);

      function rotate(x, y, z) {
        const depth = x * sy + z * cy;
        return [x * cy - z * sy, y * cp - depth * sp, y * sp + depth * cp];
      }

      function project([x, y, depth]) {
        const perspective = 37 / (37 - depth);
        const scale = 38 * perspective;
        return [canvas.width * .5 + x * scale, canvas.height * .485 - y * scale];
      }

      const visibleFaces = faceNormals
        .map((normal, index) => ({ index, depth: rotate(...normal)[2] }))
        .filter(face => face.depth > 0)
        .sort((a, b) => a.depth - b.depth);
      const blocks = frames.map(frame => {
        const [x, y, z] = frame.point;
        const t = Math.max(0, Math.min(1, (progress - frame.hash * .29) / .71));
        const drift = (1 - t) ** 3;
        const point = rotate(frame.normal)[0] * x + rotate(frame.normal)[1] * y + rotate(frame.normal)[2] * z,
          x + (x * .64 + Math.sin(frame.hash * 41) * 2.4) * drift,
          y + (y * .53 + Math.cos(frame.hash * 38) * 2.6) * drift,
          z * (1 + drift * .56)
        );
        const radius = frame.mote ? .09 + frame.hash * .20 : .419 + frame.hash * .035;
        return { frame, point, radius, drift };
      }).sort((a, b) => a.point[2] - b.point[2]);

      context.clearRect(0, 0, canvas.width, canvas.height);
      for (const block of blocks) {
        const { frame, point, radius, drift } = block;
        const corners = Array.from({ length: 8 }, (_, index) => {
          const dx = index & 1 ? radius : -radius;
          const dy = index & 2 ? radius : -radius;
          const dz = index & 4 ? radius : -radius;
          const local = rotate(dx, dy, dz);
          return project(point.map((value, axis) => value + local[axis]));
        });
        const [hue, saturation, base] = materials[frame.tint];
        context.globalAlpha = Math.max(.15, 1 - drift * .86);
        for (const { index } of visibleFaces) {
          const [first, ...rest] = faceCorners[index].map(corner => corners[corner]);
          context.beginPath();
          context.moveTo(...first);
          rest.forEach(corner => context.lineTo(...corner));
          context.closePath();
          const light = (base + frame.hash * 23 - 11) * lighting[index];
          context.fillStyle = `hsl(${hue + frame.hash * 7} ${saturation}% ${Math.min(88, light)}%)`;
          context.fill();
          context.lineWidth = .59;
          context.strokeStyle = `hsl(${hue + 12} ${saturation}% 85% / .58)`;
          context.stroke();
        }
      }
      context.globalAlpha = 1;
    }

    let frameId = 0;
    function settle() {
      cancelAnimationFrame(frameId);
      sculpture.classList.remove('fh-canvas-ready');
      replay.hidden = motion.matches;
    }

    function assemble() {
      cancelAnimationFrame(frameId);
      if (motion.matches) return;
      const started = performance.now();
      function draw(now) {
        const progress = Math.min(1, (now - started) / 1680);
        render(progress);
        sculpture.classList.add('fh-canvas-ready');
        if (progress < 1) frameId = requestAnimationFrame(draw);
      }
      frameId = requestAnimationFrame(draw);
    }

    replay.hidden = motion.matches;
    replay.addEventListener('click', assemble);
    motion.addEventListener('change', settle);
    if (!motion.matches) {
      // Give the initial paint to the poster and the navigation before assembling.
      const start = () => { if (!document.hidden) assemble(); };
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
    }
  }
}

if ('IntersectionObserver' in window && !motion.matches) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('fh-in-view');
        reveal.unobserve(entry.target);
      }
    }
  }, { threshold: .18 });
  document.querySelectorAll('.ql-hero, .fh-servers').forEach(element => reveal.observe(element));
}
