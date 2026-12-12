// Local isometric coordinates are relative to the center of the ground plate.
const ink = "#152327";
const mint = "#8cdec3";
const amber = "#f5aa72";
const grain = "·:/+×-=#";
const pitch = .36;
const spriteBounds = {x: -181, y: -213, width: 362, height: 295};

const buildings = {
  work: {
    bounds: [-151, -155, 302, 211],
    main: [-76, -51, 68, 58, 86],
    roof: "skylight",
    colors: ["#2f4d45", ink, "#477969", "#76a48c"],
    windows: [[-38, -6, 35, 64]],
    entry: [24, 48],
    equipment: "relay"
  },
  play: {
    bounds: [-154, -162, 308, 218],
    main: [-74, -55, 66, 60, 83],
    roof: "canopy",
    colors: ["#394d43", "#192c2a", "#527a67", "#bd845e"],
    windows: [[-44, -16, 25, 52], [-9, 15, 25, 52]],
    entry: [31, 53],
    equipment: "marquee"
  },
  community: {
    bounds: [-153, -175, 306, 231],
    main: [-45, -52, 62, 49, 63],
    roof: "gable",
    colors: ["#3a5145", "#243f38", "#5b7764", "#9db99e"],
    windows: [[-41, -10, 27, 47]],
    entry: [18, 40],
    equipment: "watchtower"
  },
  archive: {
    bounds: [-146, -191, 292, 247],
    main: [-66, -49, 64, 56, 89],
    roof: "tiers",
    colors: ["#4f6154", "#304944", "#6c8b76", "#b0bda1"],
    windows: [[-42, -30, 31, 66], [-24, -12, 31, 66], [-6, 6, 31, 66]],
    entry: [25, 45],
    equipment: "catalog"
  },
  services: {
    bounds: [-160, -160, 320, 216],
    main: [-52, -55, 61, 61, 81],
    roof: "bay",
    colors: ["#2d5047", "#1d3936", "#588572", "#79a891"],
    windows: [[-42, -4, 34, 59], [4, 17, 34, 59]],
    entry: [30, 51],
    equipment: "annex"
  },
  lab: {
    bounds: [-147, -180, 294, 236],
    main: [-65, -49, 66, 51, 61],
    roof: "dome",
    colors: ["#345b52", "#22403f", "#5b8b7d", "#9fc7b0"],
    windows: [[-38, -10, 22, 43], [-2, 13, 22, 43]],
    entry: [25, 46],
    equipment: "dish"
  },
  contact: {
    bounds: [-142, -150, 284, 206],
    main: [-62, -45, 62, 48, 62],
    roof: "gable",
    colors: ["#465f51", "#293e37", "#a87354", "#cf9b70"],
    windows: [[-33, 1, 22, 47]],
    entry: [16, 37],
    equipment: "flag"
  }
};

const aliases = {
  workshop: "work", projects: "work", arcade: "play", games: "play", servers: "community",
  outpost: "community", case: "archive", "case-study": "archive", systems: "services",
  service: "services", studio: "services", office: "contact", support: "contact"
};

export const BUILDING_HIT_BOUNDS = Object.freeze(Object.fromEntries(
  [...Object.keys(buildings), ...Object.keys(aliases)].map(kind => {
    const [x, y, width, height] = buildings[aliases[kind] || kind].bounds;
    return [kind, Object.freeze({x, y, width, height})];
  })
));

function noise(x, y, salt) {
  const mixed = Math.imul(x + salt, 374761393) + Math.imul(y - salt, 668265263);
  return (Math.imul(mixed ^ (mixed >>> 13), 1274126177) >>> 0) / 4294967296;
}

function project(u, v, z = 0) {
  return [Math.round(u - v), Math.round((u + v) * pitch - z)];
}

function polygon(ctx, points, color) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function pixel(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function face(ctx, points, color, texture, seed, density = .58) {
  polygon(ctx, points, color);
  if (!texture) return;
  ctx.save();
  ctx.clip();
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  ctx.fillStyle = texture;
  for (let y = Math.min(...ys); y < Math.max(...ys) + 8; y += 9) {
    for (let x = Math.min(...xs); x < Math.max(...xs) + 8; x += 9) {
      const value = noise(x, y, seed);
      if (value < density) ctx.fillText(grain[Math.floor(value * 113) % grain.length], x, y);
    }
  }
  ctx.restore();
}

function plane(u0, v0, u1, v1, z) {
  return [project(u0, v1, z), project(u0, v0, z), project(u1, v0, z), project(u1, v1, z)];
}

function wall(ctx, side, edge, from, to, bottom, top, color, texture, seed) {
  const position = side === "left" ? (a, z) => project(a, edge, z) : (a, z) => project(edge, a, z);
  face(ctx, [position(from, top), position(to, top), position(to, bottom), position(from, bottom)], color, texture, seed);
}

function block(ctx, [u0, v0, u1, v1, z], bottom, colors, seed) {
  const [left, right, top] = colors;
  wall(ctx, "left", v1, u0, u1, bottom, z, left, "#648779", seed + 19);
  wall(ctx, "right", u1, v0, v1, bottom, z, right, "#42645c", seed + 30);
  face(ctx, plane(u0, v0, u1, v1, z), top, "#7ca494", seed + 41, .73);
}

function grounds(ctx, spec, seed, onTerrain) {
  const [u0, v0, u1, v1] = spec.main;
  const [door0, door1] = spec.entry;
  const baseU0 = Math.min(-87, u0 - 9);
  const baseV0 = Math.min(-64, v0 - 9);
  const baseU1 = Math.max(89, u1 + 21);
  const baseV1 = Math.max(64, v1 + 5);
  const floor = plane(baseU0, baseV0, baseU1, baseV1, 0);
  if (onTerrain) {
    const shadow = plane(u0 - 4, v0 - 4, u1 + 13, v1 + 10, 0);
    polygon(ctx, shadow.map(([x, y]) => [x + 5, y + 6]), "#25463843");
    face(ctx, floor, "#a5b59b38", "#68837286", seed + 7, .34);
  } else {
    polygon(ctx, floor.map(([x, y]) => [x + 9, y + 12]), "#15232764");
    wall(ctx, "left", baseV1, baseU0, baseU1, -10, 0, "#577d69", "#86a38e", seed);
    wall(ctx, "right", baseU1, baseV0, baseV1, -10, 0, "#365a50", "#709583", seed + 5);
    face(ctx, floor, "#a4b59d", "#5b796a", seed + 7);
  }
  for (let u = u1; u < baseU1 + 6; u += 6) {
    const pavers = plane(u, door0 - 4, Math.min(u + 5, baseU1 + 5), door1 + 4, 1);
    polygon(ctx, pavers, u % 12 < 6 ? "#d0c8a4" : "#b1b597");
  }
  for (const [u, v, h] of [[baseU1 - 4, door0 - 12, 12], [baseU1 - 4, door1 + 11, 12]]) {
    const [x, y] = project(u, v);
    pixel(ctx, x - 2, y - h, 5, h, "#42574a");
    pixel(ctx, x - 3, y - h - 4, 7, 4, "#d89d64");
  }
}

function glass(ctx, u, left, right, bottom, top, amberGlass) {
  wall(ctx, "right", u, left - 3, right + 3, bottom - 4, top + 4, "#101d1d");
  wall(ctx, "right", u, left, right, bottom, top, amberGlass ? "#d99565" : "#61958b");
  for (let at = left; at < right; at += 6) {
    const end = Math.min(at + 4, right);
    const bright = amberGlass ? (at % 3 ? "#fac08e" : "#a7654b") : "#90bdab";
    wall(ctx, "right", u, at, end, bottom + 2, top - 3, bright);
  }
  wall(ctx, "right", u, left, right, bottom, bottom + 3, amberGlass ? "#996446" : "#497363");
  wall(ctx, "right", u, left, right, (bottom + top) / 2, (bottom + top) / 2 + 3, "#725f4b");
}

function doorway(ctx, spec) {
  const u = spec.main[2] + 1;
  const [from, to] = spec.entry;
  wall(ctx, "right", u, from - 4, to + 4, 0, 38, "#83a58c");
  wall(ctx, "right", u, from - 1, to + 1, 0, 34, "#0d1e1c");
  wall(ctx, "right", u, from + 2, to - 3, 2, 31, "#35594e");
  wall(ctx, "right", u, from + 2, to - 3, 23, 29, "#d9a573");
  wall(ctx, "right", u, to - 9, to - 6, 10, 14, mint);
  wall(ctx, "right", u, from - 2, to + 2, 0, 3, "#a7b594");
}

function panel(ctx, layout, spec, seed) {
  const [u0, v0, u1, v1, z] = layout;
  const [, , top, trim] = spec.colors;
  block(ctx, [u0 - 3, v0 - 3, u1 + 3, v1 + 3, z + 6], z - 1, [trim, top, top], seed);
}

function roof(ctx, spec, seed) {
  const [u0, v0, u1, v1, z] = spec.main;
  const [, right, top, trim] = spec.colors;
  if (spec.roof === "gable") {
    const ridge = (v0 + v1) / 2;
    const crown = z + 30;
    const colors = spec.equipment === "flag" ? ["#b68460", "#956446"] : ["#7b9680", "#527463"];
    face(ctx, [project(u0 - 4, v0 - 4, z + 3), project(u1 + 4, v0 - 4, z + 3), project(u1 + 4, ridge, crown), project(u0 - 4, ridge, crown)], colors[0], "#a4af8e", seed + 6);
    face(ctx, [project(u0 - 4, ridge, crown), project(u1 + 4, ridge, crown), project(u1 + 4, v1 + 4, z + 3), project(u0 - 4, v1 + 4, z + 3)], colors[1], "#a6af8b", seed + 10);
    face(ctx, [project(u1 + 3, v0 - 4, z + 3), project(u1 + 3, ridge, crown), project(u1 + 3, v1 + 4, z + 3)], right, trim, seed + 11);
    return;
  }
  panel(ctx, spec.main, spec, seed);
  if (spec.roof === "skylight") {
    const border = plane(u0 + 16, v0 + 13, u1 - 16, v1 - 16, z + 7);
    polygon(ctx, border, mint);
    face(ctx, plane(u0 + 21, v0 + 18, u1 - 21, v1 - 21, z + 7), "#28564d", "#639784", seed + 14, .84);
  } else if (spec.roof === "canopy") {
    block(ctx, [u0 + 12, v0 + 10, u1 - 8, v1 - 13, z + 18], z + 4,
      ["#6a755d", "#495748", "#6b8d73"], seed + 22);
    block(ctx, [u0 + 12, v0 + 10, u1 - 8, v1 - 13, z + 18], z + 4,
      ["#6b8d73", "#495748", "#6a755d"], seed + 22);
  } else if (spec.roof === "tiers") {
    block(ctx, [u0 + 17, v0 + 15, u1 - 16, v1 - 19, z + 31], z + 4,
      ["#748370", "#4c6256", "#8ea286"], seed + 20);
    block(ctx, [u0 + 22, v0 + 20, u1 - 22, v1 - 24, z + 39], z + 27,
      [trim, "#647d66", "#abc1a0"], seed + 35);
  } else if (spec.roof === "dome") {
    const cx = 0, cy = -12;
    const layers = [[42, 28, 11], [34, 23, 24], [24, 16, 36], [13, 9, 45]];
    for (const [half, deep, lift] of layers) {
      const points = plane(cx - half, cy - deep, cx + half, cy + deep, z + lift);
      const [l, b, r, f] = points;
      polygon(ctx, [l, f, [f[0], f[1] + 10], [l[0], l[1] + 10]], "#507868");
      polygon(ctx, [f, r, [r[0], r[1] + 10], [f[0], f[1] + 10]], "#335d54");
      face(ctx, [l, b, r, f], lift > 36 ? "#a0b8a4" : top, "#a1c9b2", seed + lift, .72);
    }
  } else {
    for (const v of [-28, 8, 35]) {
      block(ctx, [-19, v - 3, 12, v + 2, z + 14], z + 6, ["#7ba08a", "#416456", "#85ac94"], seed + v);
    }
  }
}

function behind(ctx, spec, seed) {
  if (spec.equipment === "watchtower") {
    const tower = [-84, -7, -48, 30, 122];
    block(ctx, tower, 0, ["#466657", "#304b42", "#628972"], seed + 43);
    block(ctx, [-89, -11, -44, 34, 130], 118, ["#6f8b73", "#456550", "#8ea78a"], seed + 45);
    glass(ctx, -47, 9, 23, 94, 113, true);
    const [x, y] = project(-70, 8, 125);
    pixel(ctx, x, y - 21, 3, 23, ink);
    polygon(ctx, [[x + 3, y - 21], [x + 23, y - 17], [x + 3, y - 10]], mint);
  } else if (spec.equipment === "annex") {
    block(ctx, [-97, -44, -49, 37, 46], 0, ["#426455", "#243f38", "#73937b"], seed + 55);
    block(ctx, [-89, -18, -76, -3, 96], 43, ["#4a7163", "#2f4f43", "#a1b29b"], seed + 59);
    block(ctx, [-91, -20, -74, 0, 101], 92, ["#a18c65", "#5b6250", "#b6ab84"], seed + 63);
  }
}

function frontage(ctx, spec, seed) {
  const [u0, v0, u1, v1, z] = spec.main;
  const workshop = spec.equipment === "relay";
  const arcade = spec.equipment === "marquee";
  for (const [left, right, bottom, top] of spec.windows) glass(ctx, u1 + 1, left, right, bottom, top, true);
  doorway(ctx, spec);
  wall(ctx, "left", v1 + 1, u0 + 17, u1 - 18, 40, 59, "#23423a");
  for (let u = u0 + 22; u < u1 - 20; u += 13) {
    wall(ctx, "left", v1 + 1, u, u + 5, 43, 55, workshop ? "#709984" : "#5a8170");
  }
  if (arcade) {
    wall(ctx, "right", u1 + 1, v0 + 5, v1 - 3, 58, 76, ink);
    for (let at = v0 + 10; at < v1 - 8; at += 11) {
      wall(ctx, "right", u1 + 2, at, at + 6, 64, 70, at % 3 ? amber : mint);
    }
    for (let at = v0 + 3; at < v1 - 4; at += 8) {
      polygon(ctx, plane(u1 + 1, at, u1 + 12, at + 8, 54), at % 3 ? "#c88662" : "#e0b48b");
    }
  }
  if (spec.equipment === "relay" || spec.equipment === "flag" || spec.equipment === "dish") {
    const [x, y] = project(u0 + 17, v0 + 12, z + 9);
    const post = spec.equipment === "flag" ? 31 : 39;
    pixel(ctx, x, y - post, 4, post, "#273d34");
    if (spec.equipment === "flag") {
      polygon(ctx, [[x + 4, y - post], [x + 24, y - post + 4], [x + 4, y - post + 13]], amber);
    } else {
      pixel(ctx, x - 7, y - post + 10, 20, 3, "#2c453c");
      pixel(ctx, x - 1, y - post - 3, 6, 5, spec.equipment === "dish" ? mint : amber);
    }
  }
  if (spec.equipment === "catalog") {
    wall(ctx, "left", v1 + 1, u0 + 33, u0 + 65, 30, 62, "#1c3530");
    for (let i = 0; i < 4; i++) wall(ctx, "left", v1 + 1, u0 + 38, u0 + 60, 36 + i * 6, 38 + i * 6, "#c0b18c");
  }
  for (const [u, v, size] of [[u0 + 5, v1 + 8, 9], [u1 + 6, v0 + 11, 8]]) {
    block(ctx, [u, v, u + size, v + size, size + 3], 0, ["#5e8b72", "#335649", "#8fb094"], seed + 11);
  }
}

const sprites = new Map();

function spriteFor(kind, seed, onTerrain) {
  const key = `${kind}:${seed}:${onTerrain}`;
  if (sprites.has(key)) return sprites.get(key);
  const {x, y, width, height} = spriteBounds;
  const sprite = document.createElement("canvas");
  sprite.width = width;
  sprite.height = height;
  const ctx = sprite.getContext("2d");
  ctx.translate(-x, -y);
  ctx.font = "600 10px ui-monospace, monospace";
  ctx.textBaseline = "top";
  const spec = buildings[kind];
  grounds(ctx, spec, seed, onTerrain);
  behind(ctx, spec, seed);
  block(ctx, spec.main, 0, spec.colors, seed);
  roof(ctx, spec, seed);
  frontage(ctx, spec, seed);
  sprites.set(key, sprite);
  if (sprites.size > 24) sprites.delete(sprites.keys().next().value);
  return sprite;
}

function drawSignBracket(ctx, sign, x, y, scale, main, entry) {
  const [, v0, u1] = main;
  const [from, to] = entry;
  const left = (sign.left - x) / scale;
  const right = (sign.right - x) / scale;
  const top = (sign.top - y) / scale;
  const bottom = (sign.bottom - y) / scale;
  const [startX, startY] = sign.side ? project(u1 + 1, v0 + 15, 21) : project(u1 + 2, (from + to) / 2, 4);
  const endX = sign.side ? left + 3 : Math.max(left + 8, Math.min(right - 8, startX));
  const endY = sign.side ? Math.max(top + 11, Math.min(bottom - 11, startY)) : top + 3;
  if (Math.hypot(endX - startX, endY - startY) > 144 ||
      (sign.side ? endX < startX : endY < startY - 2)) return;

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  if (sign.side) {
    const elbow = startX + (endX - startX) * .53;
    ctx.lineTo(elbow, startY);
    ctx.lineTo(elbow, endY);
  } else {
    const elbow = startY + (endY - startY) * .56;
    ctx.lineTo(startX, elbow);
    ctx.lineTo(endX, elbow);
  }
  ctx.lineTo(endX, endY);
  ctx.lineJoin = "miter";
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#233e33";
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#709985";
  ctx.stroke();
  pixel(ctx, startX - 4, startY - 4, 8, 8, "#314b3e");
  pixel(ctx, startX - 2, startY - 2, 4, 4, "#d5a37b");
}

export function drawBuilding(ctx, {x, y, scale = 1, kind = "work", seed = 0, active = false, sign}, time = 0, onTerrain = false) {
  const name = Object.hasOwn(buildings, kind) ? kind : aliases[kind] || "work";
  const salt = typeof seed === "string" ? [...seed].reduce((value, char) => Math.imul(value, 31) + char.codePointAt(0), 17) : seed;
  const sprite = spriteFor(name, salt, onTerrain);
  const {main, entry} = buildings[name];
  const [u0, v0, u1, v1, z] = main;
  const [from, to] = entry;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite, spriteBounds.x, spriteBounds.y);

  // Lights move on a deterministic cycle. The building outline stays fixed for hit testing.
  const glow = .6 + .34 * Math.sin(time * 2 + salt % 31);
  const high = active ? amber : `rgba(245, 170, 114, ${glow})`;
  wall(ctx, "right", u1 + 2, from + 5, to - 6, 25, 29, high);
  if (active) {
    polygon(ctx, plane(u1 + 3, from - 3, u1 + 9, to + 3, 2), mint);
    wall(ctx, "left", v1 + 3, u0 + 4, u1 - 3, z + 2, z + 4, mint);
    wall(ctx, "right", u1 + 3, v0 + 4, v1 - 3, z + 2, z + 4, amber);
  }
  if (sign) drawSignBracket(ctx, sign, x, y, scale, main, entry);
  ctx.restore();
}

// Paint the surrounding hillside before any building, so adjacent ledges never cover a facade.
const hillsideBounds = {x: -213, y: -21, width: 426, height: 174};
const hillsideCache = new Map();
const hillsideBands = [
  ["#a4b59f", "#577368", ".·-~=÷"],
  ["#719184", "#3e6156", ":/×+·|"],
  ["#456e61", "#a0ad90", "×=#:;/"]
];

function hillsideFor(salt) {
  if (hillsideCache.has(salt)) return hillsideCache.get(salt);
  const hill = document.createElement("canvas");
  hill.width = hillsideBounds.width;
  hill.height = hillsideBounds.height;
  const ctx = hill.getContext("2d");
  ctx.translate(-hillsideBounds.x, -hillsideBounds.y);
  ctx.font = "600 10px ui-monospace, monospace";
  ctx.textBaseline = "top";
  const cell = 8;
  for (let x = -208; x < 209; x += cell) {
    const edge = Math.abs(x - 6) / 218;
    const walk = Math.sin(x / 27 + salt * .21) * 8 + Math.sin(x / 12) * 3;
    const high = Math.round((-9 + edge ** 1.7 * 62 + walk + noise(Math.floor(x / 24), 0, salt) * 10) / cell) * cell;
    const low = Math.round((139 - edge ** 1.4 * 73 + walk + noise(Math.floor(x / 25), 1, salt) * 15) / cell) * cell;
    const side = Math.max(0, Math.min(1, (1 - edge) * 6));
    for (let y = high; y < low; y += cell) {
      const depth = y - high;
      const value = noise(x, y, salt + 17);
      const fade = Math.min(1, (low - y) / 40);
      const tier = depth < 24 + walk * .7 ? 0 : depth < 58 + walk * 1.1 ? 1 : 2;
      const [base, glyph, marks] = hillsideBands[tier];
      if ((depth === 0 && value < .32) || (fade * side < .37 && value < .29)) continue;
      ctx.globalAlpha = side * fade * (depth === 0 ? .67 : .93);
      pixel(ctx, x, y, cell, cell, base);
      if (value > .32) {
        ctx.fillStyle = glyph;
        ctx.fillText(marks[Math.floor(value * 101) % marks.length], x, y - 1);
      }
    }
  }
  hillsideCache.set(salt, hill);
  if (hillsideCache.size > 24) hillsideCache.delete(hillsideCache.keys().next().value);
  return hill;
}

export function drawBuildingGround(ctx, {x, y, scale = 1, seed = 0}) {
  const salt = typeof seed === "string" ? [...seed].reduce((value, char) => Math.imul(value, 31) + char.codePointAt(0), 17) : seed;
  const hill = hillsideFor(salt);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(hill, hillsideBounds.x, hillsideBounds.y);
  ctx.restore();
}
