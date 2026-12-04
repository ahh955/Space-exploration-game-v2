// All canvas work is deferred until a texture is requested.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function canvas(size) {
  const c = document.createElement('canvas');
  c.width = c.height = Math.max(8, Math.floor(size));
  return c;
}
function texture(c, repeat = false) {
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  if (repeat) t.wrapS = THREE.RepeatWrapping;
  return t;
}
function field(rng, n = 32) {
  const a = Float32Array.from({ length: n * n }, () => rng());
  return (u, v) => {
    const x = ((u % 1 + 1) % 1) * n, y = ((v % 1 + 1) % 1) * n;
    const ix = Math.floor(x), iy = Math.floor(y);
    let fx = x - ix, fy = y - iy;
    fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy);
    const at = (dx, dy) => a[((iy + dy) % n) * n + ((ix + dx) % n)];
    return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy)
      + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
  };
}
function blob(ctx, x, y, r, color, alpha = 1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${color},${alpha})`);
  g.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
export function planetTexture(type, seed, size = 512) {
  const c = canvas(size), ctx = c.getContext('2d'), rng = mulberry32(seed);
  size = c.width;
  const noise = field(rng), broad = field(rng, 8), data = ctx.createImageData(size, size);
  const phase = rng() * 6.28;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size, v = y / size;
    const n = noise(u, v), b = broad(u, v), grain = (rng() - 0.5) * 12;
    let r, g, bl;
    if (type === 'gas') {
      const band = Math.sin(v * 90 + n * 2 + Math.sin(u * Math.PI * 8 + phase) * 0.5);
      const t = (band + 1) / 2;
      r = 112 + t * 105 + b * 25; g = 72 + t * 91 + b * 30; bl = 75 + t * 48 + b * 38;
    } else if (type === 'ice') {
      const sea = Math.max(0, (0.5 - b) * 4);
      r = 218 - sea * 167 + n * 25; g = 233 - sea * 106 + n * 15; bl = 244 - sea * 53;
    } else if (type === 'lava') {
      r = 22 + n * 29 + b * 14; g = 17 + n * 20; bl = 23 + n * 22;
    } else {
      r = 67 + b * 91 + n * 34; g = 58 + b * 70 + n * 28; bl = 52 + b * 54 + n * 27;
    }
    const i = (y * size + x) * 4;
    data.data[i] = r + grain; data.data[i + 1] = g + grain; data.data[i + 2] = bl + grain; data.data[i + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  if (type === 'rocky') pits(ctx, rng, size, 100);
  if (type === 'ice' || type === 'lava') {
    const lava = type === 'lava';
    for (let j = 0; j < 34; j++) {
      let x = rng() * size, y = rng() * size;
      const points = [[x, y]];
      for (let k = 0; k < 9; k++) { x += (rng() - 0.45) * size * 0.09; y += rng() * size * 0.045; points.push([x, y]); }
      for (let pass = 0; pass < 2; pass++) {
        ctx.strokeStyle = lava ? (pass ? '#ffd16a' : '#ef4a08') : (pass ? '#73c5e1' : '#368cb4');
        ctx.lineWidth = size * (pass ? 0.0018 : 0.007);
        ctx.shadowColor = lava ? '#ff5a00' : 'transparent'; ctx.shadowBlur = lava ? size * 0.013 : 0;
        for (const offset of [-size, 0, size]) {
          ctx.beginPath(); ctx.moveTo(points[0][0] + offset, points[0][1]);
          for (const p of points) ctx.lineTo(p[0] + offset, p[1]);
          ctx.stroke();
        }
      }
    }
    ctx.shadowBlur = 0;
  }
  return texture(c, true);
}
function pits(ctx, rng, size, count) {
  for (let i = 0; i < count; i++) {
    const x = rng() * size, y = rng() * size, r = (0.005 + rng() * 0.035) * size;
    for (const offset of [-size, 0, size]) {
      const g = ctx.createRadialGradient(x + offset - r * 0.25, y - r * 0.25, 0, x + offset, y, r);
      g.addColorStop(0, 'rgba(12,9,8,0.65)'); g.addColorStop(0.72, 'rgba(20,16,12,0.35)');
      g.addColorStop(0.88, 'rgba(218,198,160,0.4)'); g.addColorStop(1, 'rgba(90,75,60,0)');
      ctx.fillStyle = g; ctx.fillRect(x + offset - r, y - r, r * 2, r * 2);
    }
  }
}
export function cloudTexture(seed, size = 512) {
  const c = canvas(size), ctx = c.getContext('2d'), rng = mulberry32(seed), n = field(rng, 12);
  size = c.width;
  const d = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const a = Math.max(0, n(x / size, y / size) - 0.48) * 400, i = (y * size + x) * 4;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = a;
  }
  ctx.putImageData(d, 0, 0); return texture(c, true);
}
export function glowTexture(rgb) {
  const c = canvas(128), ctx = c.getContext('2d');
  blob(ctx, 64, 64, 64, rgb.join(',')); return texture(c);
}
export function starSpriteTexture() {
  const c = canvas(128), ctx = c.getContext('2d');
  blob(ctx, 64, 64, 64, '255,255,255'); blob(ctx, 64, 64, 24, '255,255,255');
  return texture(c);
}
export function nebulaTexture(seed, size = 1024) {
  const c = canvas(size), ctx = c.getContext('2d'), rng = mulberry32(seed);
  size = c.width; ctx.fillStyle = '#020510'; ctx.fillRect(0, 0, size, size);
  const colors = ['101,48,158', '25,116,126', '145,52,94'];
  const count = 3 + Math.floor(rng() * 3);
  for (let i = 0; i < count; i++) {
    const x = rng() * size, y = size * (0.2 + rng() * 0.6), r = size * (0.14 + rng() * 0.16);
    for (let j = 0; j < 12; j++) {
      const bx = x + (rng() - 0.5) * r * 1.7, by = y + (rng() - 0.5) * r;
      const radius = r * (0.4 + rng() * 0.4);
      for (const off of [-size, 0, size]) blob(ctx, bx + off, by, radius, colors[i % 3], 0.13);
    }
  }
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = `rgba(204,218,255,${0.08 + rng() * 0.4})`;
    ctx.fillRect(rng() * size, rng() * size, 1, 1);
  }
  return texture(c, true);
}
export function asteroidTexture(seed, size = 256) {
  const c = canvas(size), ctx = c.getContext('2d'), rng = mulberry32(seed), n = field(rng, 24);
  size = c.width; const d = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const b = 55 + n(x / size, y / size) * 82 + rng() * 20, i = (y * size + x) * 4;
    d.data[i] = b; d.data[i + 1] = b * 0.9; d.data[i + 2] = b * 0.79; d.data[i + 3] = 255;
  }
  ctx.putImageData(d, 0, 0); pits(ctx, rng, size, 65); return texture(c, true);
}
export function ringTexture(seed, size = 512) {
  // RingGeometry UVs map the complete annulus into a square.
  const c = canvas(size), ctx = c.getContext('2d'), rng = mulberry32(seed);
  size = c.width; const d = ctx.createImageData(size, size);
  const bands = Float32Array.from({ length: 160 }, () => 0.35 + rng() * 0.65);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const r = Math.hypot(x / size - 0.5, y / size - 0.5) * 2, i = (y * size + x) * 4;
    const edge = Math.max(0, Math.min(1, (r - 0.52) / 0.07, (1 - r) / 0.07));
    const band = bands[Math.min(159, Math.floor(r * 159))];
    d.data[i] = 206; d.data[i + 1] = 180; d.data[i + 2] = 139; d.data[i + 3] = edge * band * 205;
  }
  ctx.putImageData(d, 0, 0); return texture(c);
}
