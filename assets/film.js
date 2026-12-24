// The film layer redraws the island art on a canvas while the camera moves,
// so a walk-in can have what a still image cannot: motion blur that follows
// the scroll speed, light that floods the lens at a doorway, and a bank of
// cloud that passes between islands. Every effect is a function of the page
// position, so scrolling back plays the shot in reverse. At rest the page
// shows the ordinary images again and this canvas is empty.

const QUAD = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
const TAPS = 14;

const LAYER_VERTEX = `
attribute vec2 aPos;
uniform vec4 uBox;      // the image box in view pixels: x, y, width, height
uniform vec4 uArt;      // where the artwork sits inside that box, 0 to 1
uniform vec2 uPivot;    // the point the move turns and grows around
uniform vec2 uShift;    // pixels
uniform float uScale;
uniform float uTurn;
uniform vec2 uView;
varying vec2 vUv;
void main() {
  vec2 at = mix(uArt.xy, uArt.zw, aPos);
  vec2 local = (at - uPivot) * uBox.zw * uScale;
  float c = cos(uTurn), s = sin(uTurn);
  local = vec2(c * local.x - s * local.y, s * local.x + c * local.y);
  vec2 p = uBox.xy + uPivot * uBox.zw + uShift + local;
  gl_Position = vec4(p.x / uView.x * 2. - 1., 1. - p.y / uView.y * 2., 0., 1.);
  vUv = aPos;
}`;

const LAYER_FRAGMENT = `
precision mediump float;
uniform sampler2D uTex;
uniform vec2 uFocus;    // the blur streaks away from this point
uniform float uBlur;
uniform float uAlpha;
uniform float uGain;    // above 1 the picture is overexposed
uniform float uNight;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec4 tap(vec2 uv) {
  vec2 edge = step(vec2(0.), uv) * step(uv, vec2(1.));
  return texture2D(uTex, uv) * edge.x * edge.y;
}
void main() {
  vec4 sum;
  if (uBlur < .002) sum = tap(vUv);
  else {
    sum = vec4(0.);
    float jitter = hash(gl_FragCoord.xy) - .5;
    for (int i = 0; i < ${TAPS}; i++) {
      float t = (float(i) + jitter) / ${TAPS - 1}. - .5;
      sum += tap(uFocus + (vUv - uFocus) * (1. + uBlur * t));
    }
    sum /= ${TAPS}.;
  }
  vec3 color = sum.rgb / max(sum.a, .0001);
  color *= mix(1., .84, uNight);
  color = (color - .5) * mix(1., 1.05, uNight) + .5;
  color = mix(vec3(dot(color, vec3(.299, .587, .114))), color, mix(1., 1.19, uNight));
  color = mix(color, vec3(1., .97, .9), clamp(uGain - 1., 0., 1.) * .85) * max(1., uGain * .5 + .5);
  gl_FragColor = vec4(clamp(color, 0., 1.) * sum.a, sum.a) * uAlpha;
}`;

const LENS_VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos * 2. - 1., 0., 1.); }`;

const LENS_FRAGMENT = `
precision mediump float;
uniform vec2 uView;
uniform float uRatio;
uniform vec2 uLight;
uniform float uGlow;
uniform float uCloud;
uniform float uCloudShift;
uniform float uTravel;
uniform float uRush;
uniform float uNight;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), f.x),
             mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), f.x), f.y);
}
float fbm(vec2 p) { return noise(p) * .55 + noise(p * 2.1 + 7.) * .3 + noise(p * 4.3 + 19.) * .15; }
void over(inout vec4 base, vec3 color, float alpha) {
  base = base * (1. - alpha) + vec4(color * alpha, alpha);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uView.y * uRatio - gl_FragCoord.y) / uRatio;
  float reach = max(uView.x, uView.y);
  vec4 shot = vec4(0.);

  // Loose blocks rush past the lens on the way to a door.
  if (uRush > .01) {
    for (int i = 0; i < 16; i++) {
      float n = float(i);
      float f = fract(hash(vec2(n, 3.)) + uTravel * (1.6 + hash(vec2(n, 9.))));
      float angle = n * 2.399 + hash(vec2(n, 5.)) * .9;
      vec2 at = uLight + vec2(cos(angle), sin(angle) * .72) * (.08 + f * f * .95) * reach;
      float size = mix(2., 30., f * f * f);
      vec2 d = abs(p - at);
      float box = step(max(d.x, d.y), size);
      float pick = hash(vec2(n, 1.));
      vec3 tone = pick < .4 ? vec3(1.) : pick < .7 ? vec3(1., .5, .2) : vec3(.55, .78, .3);
      tone = mix(tone, tone * vec3(.5, .58, .8), uNight);
      over(shot, tone, box * uRush * sin(3.1416 * f) * .7);
    }
  }

  // A bank of voxel cloud crosses the frame between islands.
  if (uCloud > .003) {
    float cell = max(9., reach / 96.);
    vec2 grid = floor(p / cell);
    vec2 q = vec2(grid.x, grid.y + floor(uCloudShift * 70.)) * .05;
    float bank = fbm(q) + (uCloud * 1.28 - .86);
    float cover = smoothstep(.44, .56, bank);
    // Thin edges are a little cooler, so the bank has some body.
    float body = smoothstep(.5, .8, bank);
    vec3 day = mix(vec3(.93, .955, .98), vec3(1., .995, .985), body);
    vec3 dusk = mix(vec3(.2, .26, .43), vec3(.13, .17, .31), body);
    over(shot, mix(day, dusk, uNight), cover);
  }

  // Light floods the lens while the camera crosses a threshold.
  if (uGlow > .003) {
    vec2 away = p - uLight;
    float d = length(away) / (mix(.22, 1.7, uGlow) * reach);
    float rays = .9 + .1 * sin(atan(away.y, away.x) * 9. + uTravel * 5.);
    float bloom = pow(clamp(1. - d, 0., 1.), 1.35) * rays;
    vec3 warm = mix(vec3(1., .965, .86), vec3(1., .7, .34), uNight);
    over(shot, warm, clamp(bloom * uGlow * 1.15, 0., .94) * mix(1., .72, uNight));
  }
  gl_FragColor = shot;
}`;

function program(gl, vertex, fragment) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(made, shader);
  }
  gl.bindAttribLocation(made, 0, 'aPos');
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made));
  const at = {};
  const count = gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < count; i++) {
    const { name } = gl.getActiveUniform(made, i);
    at[name] = gl.getUniformLocation(made, name);
  }
  return { made, at };
}

export function mountFilm(view, images) {
  const canvas = document.createElement('canvas');
  canvas.className = 'film';
  canvas.setAttribute('aria-hidden', 'true');
  const options = { alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
  const gl = canvas.getContext('webgl2', options) || canvas.getContext('webgl', options);
  if (!gl) return;
  const smooth = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

  const layer = program(gl, LAYER_VERTEX, LAYER_FRAGMENT);
  const lens = program(gl, LENS_VERTEX, LENS_FRAGMENT);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, QUAD, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.clearColor(0, 0, 0, 0);

  let alive = true, shown = false;
  let width = 0, height = 0, ratio = 1;
  let before = 0, beforeAt = 0, pace = 0;
  const frames = new Map();   // image -> where it sits in the view when still
  const prints = new Map();   // image -> its texture and the file it came from

  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    alive = false;
    canvas.hidden = true;
  });
  view.querySelector('.sky').after(canvas);

  function print(image) {
    const known = prints.get(image);
    // While a sharper file is on its way, keep filming with the one we have.
    if (!image.complete || !image.naturalWidth) return known?.texture;
    if (known?.source === image.currentSrc) return known.texture;
    const texture = known?.texture || gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    } catch { return; }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (smooth) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    prints.set(image, { texture, source: image.currentSrc });
    return texture;
  }

  // Read where each image sits when nothing is moving it. Hidden islands are
  // shown for the reading and put back before the browser paints.
  function measure() {
    if (!alive) return;
    const frame = view.getBoundingClientRect();
    width = view.clientWidth;
    height = view.clientHeight;
    ratio = Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(3.2e6 / Math.max(1, width * height)));
    canvas.width = Math.max(1, Math.round(width * ratio));
    canvas.height = Math.max(1, Math.round(height * ratio));
    gl.viewport(0, 0, canvas.width, canvas.height);
    for (const image of images) {
      const stop = image.closest('.island');
      const wasHidden = stop.hidden, moved = image.style.transform;
      stop.hidden = false;
      image.style.transform = 'none';
      const box = image.getBoundingClientRect();
      stop.hidden = wasHidden;
      image.style.transform = moved;
      // The art is fitted inside its box without cropping.
      const shape = (image.naturalWidth || image.width) / (image.naturalHeight || image.height);
      const fitted = Math.min(box.width, box.height * shape);
      const insetX = (1 - fitted / box.width) / 2, insetY = (1 - fitted / shape / box.height) / 2;
      frames.set(image, {
        box: [box.left - frame.left, box.top - frame.top, box.width, box.height],
        art: [insetX, insetY, 1 - insetX, 1 - insetY],
      });
    }
    shown = false;
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  function clear() {
    pace = 0;
    beforeAt = 0;
    if (!shown || !alive) return;
    shown = false;
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  // Draw one frame of the shot. Returns false when a picture is not ready,
  // and the page then shows its own images for that frame instead.
  function render(shot) {
    if (!alive || !width) return false;
    const ready = shot.layers.map(([image]) => frames.get(image) && print(image));
    if (ready.some(texture => !texture)) return false;

    // Blur follows how fast the camera is really moving, like a shutter.
    const now = performance.now();
    if (beforeAt) {
      const speed = Math.abs(shot.at - before) / Math.max(8, now - beforeAt) * 1000;
      pace += (Math.min(1, speed / 1.1) - pace) * .35;
    }
    before = shot.at;
    beforeAt = now;

    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(layer.made);
    gl.uniform2f(layer.at.uView, width, height);
    gl.uniform1f(layer.at.uNight, shot.night ? 1 : 0);
    let lightX = width / 2, lightY = height / 2;
    shot.layers.forEach(([image, pose], i) => {
      const { box, art } = frames.get(image);
      const pivotX = pose.px ?? .5, pivotY = pose.py ?? .5;
      // A layer can also head for the middle of the screen, not only its box.
      const lead = pose.lead || 0;
      const shiftX = pose.x / 100 * box[2] + lead * (width / 2 - box[0] - box[2] / 2);
      const shiftY = pose.y / 100 * box[3] + lead * (height * .46 - box[1] - box[3] / 2);
      if (image === shot.light) {
        lightX = box[0] + pivotX * box[2] + shiftX;
        lightY = box[1] + pivotY * box[3] + shiftY;
      }
      gl.bindTexture(gl.TEXTURE_2D, ready[i]);
      gl.uniform4fv(layer.at.uBox, box);
      gl.uniform4fv(layer.at.uArt, art);
      gl.uniform2f(layer.at.uPivot, pivotX, pivotY);
      gl.uniform2f(layer.at.uShift, shiftX, shiftY);
      gl.uniform1f(layer.at.uScale, pose.scale);
      gl.uniform1f(layer.at.uTurn, (pose.turn || 0) * Math.PI / 180);
      gl.uniform2f(layer.at.uFocus, (pivotX - art[0]) / (art[2] - art[0]), (pivotY - art[1]) / (art[3] - art[1]));
      gl.uniform1f(layer.at.uBlur, (pose.blur || 0) * (.3 + 1.1 * pace));
      gl.uniform1f(layer.at.uAlpha, pose.opacity);
      gl.uniform1f(layer.at.uGain, pose.gain || 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });

    gl.useProgram(lens.made);
    gl.uniform2f(lens.at.uView, width, height);
    gl.uniform1f(lens.at.uRatio, ratio);
    gl.uniform2f(lens.at.uLight, lightX, lightY);
    gl.uniform1f(lens.at.uGlow, shot.glow);
    gl.uniform1f(lens.at.uCloud, shot.cloud);
    gl.uniform1f(lens.at.uCloudShift, shot.drift);
    gl.uniform1f(lens.at.uTravel, shot.travel);
    gl.uniform1f(lens.at.uRush, shot.rush);
    gl.uniform1f(lens.at.uNight, shot.night ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    shown = true;
    return true;
  }

  // A sharper file can arrive after the first frame; print it when it does.
  // The page's own image takes over the instant the camera stops, so it must
  // be ready to paint in that same frame.
  for (const image of images) {
    image.decoding = 'sync';
    image.decode?.().catch(() => {});
    image.addEventListener('load', () => prints.has(image) && print(image));
  }
  return { measure, render, clear };
}
