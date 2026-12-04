import { planetTexture, cloudTexture, starSpriteTexture, nebulaTexture, asteroidTexture, ringTexture, glowTexture } from './textures.js';
import { makeRng } from './util.js';

const DEFAULT_QUALITY = { pixelRatio: 1, stars: 2200, asteroids: 110, shadows: false, antialias: true };
// Each root owns its resources. Sets prevent double disposal of shared meshes.
function release(root) {
  if (!root) return;
  const geometries = new Set(), materials = new Set(), textures = new Set();
  root.traverse(obj => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of list) {
        materials.add(m);
        for (const key of Object.keys(m)) if (m[key] && m[key].isTexture) textures.add(m[key]);
      }
    }
    if (obj.isLight && obj.dispose) obj.dispose();
    if (obj.isInstancedMesh && obj.dispose) obj.dispose();
  });
  for (const t of textures) t.dispose();
  for (const m of materials) m.dispose();
  for (const g of geometries) g.dispose();
  root.removeFromParent();
}
function quality(preset) {
  const q = { ...DEFAULT_QUALITY, ...preset };
  q.pixelRatio = Math.max(0.5, Math.min(3, Number(q.pixelRatio) || 1));
  q.stars = Math.max(0, Math.floor(Number(q.stars) || 0));
  q.asteroids = Math.max(0, Math.floor(Number(q.asteroids) || 0));
  q.antialias = !!q.antialias; q.shadows = !!q.shadows;
  return q;
}
export class GameRenderer {
  constructor(canvas, preset) {
    this.canvas = canvas; this.quality = quality(preset);
    this.width = Math.max(1, canvas.clientWidth || canvas.width || 1);
    this.height = Math.max(1, canvas.clientHeight || canvas.height || 1);
    this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x020510); this.scene.fog = null;
    this.camera = new THREE.PerspectiveCamera(62, this.width / this.height, 0.1, 12000);
    this.camera.position.set(0, 14, -26); this.camera.lookAt(0, 0, 0);
    this.scene.add(this.camera); this.scene.userData.camera = this.camera;
    this.scene.add(new THREE.AmbientLight(0x8999c0, 0.3));
    this.sunLight = new THREE.DirectionalLight(0xffe8ce, 1.5); this.sunLight.position.set(50, 35, 20);
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.left = this.sunLight.shadow.camera.bottom = -65;
    this.sunLight.shadow.camera.right = this.sunLight.shadow.camera.top = 65;
    this.sunLight.shadow.camera.far = 800;
    this.scene.add(this.sunLight, this.sunLight.target, new THREE.HemisphereLight(0x6584c2, 0x171122, 0.35));
    this.time = 0; this.menuTime = 0; this.contextLost = false; this.disposed = false;
    this.spins = []; this.markers = []; this.ship = null; this.system = null; this.systemData = null;
    this.sunSprite = this.beacon = this.gateDisc = this.showcase = this.asteroids = null;
    this._desired = new THREE.Vector3(); this._look = new THREE.Vector3();
    this._projected = new THREE.Vector3(); this._relative = new THREE.Vector3(); this._menuCenter = new THREE.Vector3();
    this._lost = event => { event.preventDefault(); this.contextLost = true; console.warn('Space view: WebGL context lost; waiting for restoration.'); };
    this._restored = () => { this.contextLost = false; };
    canvas.addEventListener('webglcontextlost', this._lost, false);
    canvas.addEventListener('webglcontextrestored', this._restored, false);
    this._createRenderer();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 32, 16), new THREE.MeshBasicMaterial({ map: nebulaTexture(0x4e555341), side: THREE.BackSide, depthWrite: false, fog: false }));
    this.sky.renderOrder = -10; this.sky.frustumCulled = false; this.scene.add(this.sky);
    this._buildStars();
    // A title screen can render immediately, before a gameplay system exists.
    this.buildSystem({ star: { color: 0xffd39a, size: 9 }, planets: [{ id: 'showcase', type: 'gas', seed: 8217, radius: 12, pos: { x: 45, y: 0, z: 15 }, ring: true }], asteroids: [], events: [], station: null, gate: null });
  }
  _createRenderer() {
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: this.quality.antialias, alpha: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.quality.pixelRatio);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.outputEncoding = THREE.sRGBEncoding;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.1;
    this.renderer.shadowMap.enabled = this.quality.shadows; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.sunLight.castShadow = this.quality.shadows;
  }
  _buildStars() {
    release(this.stars);
    const rng = makeRng(0x73746172), count = this.quality.stars;
    const positions = new Float32Array(count * 3), colors = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const y = rng() * 2 - 1, a = rng() * Math.PI * 2, r = Math.sqrt(1 - y * y), k = i * 3;
      positions[k] = Math.cos(a) * r * 4200; positions[k + 1] = y * 4200; positions[k + 2] = Math.sin(a) * r * 4200;
      const b = 0.45 + rng() * 0.55; colors[k] = b * (0.8 + rng() * 0.2); colors[k + 1] = b * 0.9; colors[k + 2] = b;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(positions, 3)); geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.stars = new THREE.Points(geo, new THREE.PointsMaterial({ vertexColors: true, size: 2, sizeAttenuation: false, depthWrite: false, fog: false }));
    this.stars.frustumCulled = false; this.stars.renderOrder = -9; this.scene.add(this.stars);
  }
  setQuality(preset) {
    if (this.disposed) return;
    const next = quality(preset), previous = this.quality; this.quality = next;
    if (next.antialias !== previous.antialias) {
      // WebGL locks context attributes at first creation. Reuse the supplied
      // canvas so input handlers remain intact; some browsers retain its AA.
      this.renderer.dispose(); this._createRenderer();
    } else {
      this.renderer.setPixelRatio(next.pixelRatio); this.renderer.setSize(this.width, this.height, false);
      this.renderer.shadowMap.enabled = next.shadows; this.sunLight.castShadow = next.shadows;
    }
    if (next.stars !== previous.stars) this._buildStars();
    if (next.asteroids !== previous.asteroids && this.systemData) this._buildAsteroids(this.systemData.asteroids || []);
  }
  buildSystem(sys) {
    if (this.disposed) return;
    release(this.system); this.spins.length = this.markers.length = 0;
    this.sunSprite = this.beacon = this.gateDisc = this.showcase = this.asteroids = null;
    this.systemData = sys; this.time = this.menuTime = 0;
    this.system = new THREE.Group(); this.system.name = 'system'; this.scene.add(this.system);
    const mesh = (geo, mat, parent = this.system) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
    const unitSphere = new THREE.SphereGeometry(1, 40, 24);
    const star = sys.star || { color: 0xffdfaa, size: 8 };
    const sunRadius = Math.max(0.1, star.size || 8), sunColor = new THREE.Color(star.color);
    this.sun = mesh(unitSphere, new THREE.MeshBasicMaterial({ color: sunColor })); this.sun.scale.setScalar(sunRadius);
    this.sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: starSpriteTexture(), color: sunColor, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.sunGlowSize = sunRadius * 7; this.sunSprite.scale.setScalar(this.sunGlowSize); this.system.add(this.sunSprite);
    this.system.add(new THREE.PointLight(sunColor, 1.7, 1800, 1)); this.sunLight.color.copy(sunColor);
    for (const p of sys.planets || []) {
      const radius = Math.max(0.1, p.radius), root = new THREE.Group(); root.position.copy(p.pos); this.system.add(root);
      root.name = p.name || p.id || 'planet';
      const map = planetTexture(p.type, p.seed);
      const material = new THREE.MeshStandardMaterial({ map, roughness: p.type === 'ice' ? 0.48 : 0.88, metalness: 0.03 });
      if (p.type === 'lava') { material.emissive.set(0xff600b); material.emissiveMap = map; material.emissiveIntensity = 0.8; }
      const body = mesh(unitSphere, material, root); body.scale.setScalar(radius); body.receiveShadow = true;
      const rng = makeRng(p.seed); this.spins.push({ obj: body, speed: 0.012 + rng() * 0.025 });
      const atmosphere = mesh(unitSphere, new THREE.MeshBasicMaterial({ color: p.type === 'lava' ? 0xff6020 : p.type === 'ice' ? 0x8adfff : 0x577bda, side: THREE.BackSide, transparent: true, opacity: 0.105, blending: THREE.AdditiveBlending, depthWrite: false }), root);
      atmosphere.scale.setScalar(radius * 1.045);
      if (p.type === 'rocky' || p.type === 'gas') {
        const clouds = mesh(unitSphere, new THREE.MeshStandardMaterial({ map: cloudTexture(p.seed + 7919), transparent: true, opacity: p.type === 'gas' ? 0.18 : 0.48, depthWrite: false, roughness: 1 }), root);
        clouds.scale.setScalar(radius * 1.018); this.spins.push({ obj: clouds, speed: 0.038 });
      }
      if (p.ring) {
        const ring = mesh(new THREE.RingGeometry(radius * 1.3, radius * 2.5, 96), new THREE.MeshStandardMaterial({ map: ringTexture(p.seed), side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false, roughness: 0.9 }), root);
        ring.rotation.set(-Math.PI / 2 + 0.17, 0.1, 0.2);
      }
      if (p.moon) {
        const moon = mesh(unitSphere, new THREE.MeshStandardMaterial({ map: planetTexture('rocky', p.moon.seed, 256), roughness: 1 }), root);
        const a = rng() * Math.PI * 2; moon.position.set(Math.cos(a) * p.moon.dist, radius * 0.2, Math.sin(a) * p.moon.dist);
        moon.scale.setScalar(p.moon.radius); this.spins.push({ obj: moon, speed: 0.02 });
      }
      if (!this.showcase) { this.showcase = root; this.showcaseRadius = radius; }
    }
    // With no planets the star is the menu's orbit target.
    if (!this.showcase) { this.showcase = this.sun; this.showcaseRadius = sunRadius; }
    this._buildAsteroids(sys.asteroids || []);
    if (sys.station) this._buildStation(sys.station.pos);
    if (sys.gate) this._buildGate(sys.gate.pos);
    const eventColors = { relic: 0xffd767, anomaly: 0xb078ff, derelict: 0x78dbff, flare: 0xff6c38, signal: 0x51ffd5 };
    const markerGeo = new THREE.OctahedronGeometry(0.85);
    for (const e of sys.events || []) {
      const obj = mesh(markerGeo, new THREE.MeshStandardMaterial({ color: eventColors[e.kind] || 0xb88cff, emissive: eventColors[e.kind] || 0xb88cff, emissiveIntensity: 1.5, metalness: 0.5, roughness: 0.3 }));
      obj.position.copy(e.pos); obj.userData.event = e;
      this.markers.push({ obj, y: e.pos.y, phase: this.markers.length * 2.4 });
    }
    // Empty systems allocate these shared geometries without adding meshes.
    if (!(sys.events || []).length) markerGeo.dispose();
  }
  _buildAsteroids(list) {
    release(this.asteroids); this.asteroids = null;
    const count = Math.min(list.length, this.quality.asteroids); if (!count) return;
    const geo = new THREE.IcosahedronGeometry(1, 1), p = geo.attributes.position;
    // A single shared irregular geometry keeps the field to one draw call.
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const s = 1 + Math.sin(x * 19 + y * 31 + z * 43) * 0.13;
      p.setXYZ(i, x * s, y * s, z * s);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ map: asteroidTexture(0xa57e), roughness: 0.98, metalness: 0.1 });
    const field = new THREE.InstancedMesh(geo, mat, count), dummy = new THREE.Object3D(), color = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const a = list[i], rng = makeRng(a.seed);
      dummy.position.copy(a.pos); dummy.rotation.set(rng() * 6.28, rng() * 6.28, rng() * 6.28);
      const r = Math.max(0.01, a.radius); dummy.scale.set(r * (0.8 + rng() * 0.4), r * (0.8 + rng() * 0.4), r * (0.8 + rng() * 0.4));
      dummy.updateMatrix(); field.setMatrixAt(i, dummy.matrix); color.setHSL(0.065 + rng() * 0.035, 0.1, 0.55 + rng() * 0.3); field.setColorAt(i, color);
    }
    field.frustumCulled = false; field.instanceMatrix.needsUpdate = true; field.castShadow = field.receiveShadow = true;
    this.asteroids = field; this.system.add(field);
  }
  _buildStation(pos) {
    const root = new THREE.Group(); root.position.copy(pos); root.name = 'station'; this.system.add(root);
    const hull = new THREE.MeshStandardMaterial({ color: 0x738399, metalness: 0.8, roughness: 0.38 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x1c2c43, metalness: 0.75, roughness: 0.4 });
    const windows = new THREE.MeshStandardMaterial({ color: 0x8de7ff, emissive: 0x43cfff, emissiveIntensity: 1.8 });
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
    add(new THREE.CylinderGeometry(3, 3.6, 3, 16), hull, 0, 0, 0);
    const torus = add(new THREE.TorusGeometry(6, 0.65, 8, 48), dark, 0, 0, 0); torus.rotation.x = Math.PI / 2;
    const box = new THREE.BoxGeometry(1, 1, 1);
    for (const side of [-1, 1]) {
      const arm = add(box, hull, side * 5, 0, 0); arm.scale.set(6, 0.5, 1);
      const pod = add(box, dark, side * 8, 0, 0); pod.scale.set(2, 1, 6);
      for (let i = -2; i <= 2; i++) { const w = add(box, windows, side * 8, 0.56, i); w.scale.set(1.7, 0.08, 0.16); }
    }
    for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, w = add(box, windows, Math.cos(a) * 3.15, 0.65, Math.sin(a) * 3.15); w.rotation.y = -a; w.scale.set(0.12, 0.28, 0.55); }
    add(new THREE.CylinderGeometry(0.1, 0.18, 3, 8), hull, 0, 3, 0);
    this.beacon = new THREE.PointLight(0xff5146, 2, 22); this.beacon.position.set(0, 4.7, 0); root.add(this.beacon);
    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture([255, 75, 55]), blending: THREE.AdditiveBlending, depthWrite: false }));
    lamp.scale.setScalar(2); this.beacon.add(lamp); this.beaconSprite = lamp;
  }
  _buildGate(pos) {
    const root = new THREE.Group(); root.position.copy(pos); root.name = 'jump-gate'; this.system.add(root);
    const frame = new THREE.Mesh(new THREE.TorusGeometry(5, 0.65, 12, 64), new THREE.MeshStandardMaterial({ color: 0x3e6178, metalness: 0.85, roughness: 0.3, emissive: 0x12495f, emissiveIntensity: 0.5 })); root.add(frame);
    const inner = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.1, 8, 64), new THREE.MeshBasicMaterial({ color: 0x54eaff })); root.add(inner);
    this.gateDisc = new THREE.Mesh(new THREE.CircleGeometry(4.4, 64), new THREE.MeshBasicMaterial({ map: glowTexture([80, 150, 255]), color: 0x71dfff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); root.add(this.gateDisc);
    // Offset arcs make disc rotation visible without a shader or animated map.
    const arcGeo = new THREE.TorusGeometry(2.9, 0.06, 4, 48, Math.PI * 1.35);
    const arcMat = new THREE.MeshBasicMaterial({ color: 0x85ebff, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 3; i++) { const arc = new THREE.Mesh(arcGeo, arcMat); arc.scale.setScalar(0.45 + i * 0.25); arc.rotation.z = i * 2.1; arc.position.z = 0.05; this.gateDisc.add(arc); }
  }
  setShipModel(group) {
    if (this.ship === group || this.disposed) return;
    release(this.ship); this.ship = group || null;
    if (group) this.scene.add(group);
  }
  _animate(dt) {
    this.time += dt;
    for (let i = 0; i < this.spins.length; i++) this.spins[i].obj.rotation.y += dt * this.spins[i].speed;
    for (let i = 0; i < this.markers.length; i++) {
      const m = this.markers[i]; m.obj.position.y = m.y + Math.sin(this.time * 1.5 + m.phase) * 0.7; m.obj.rotation.y += dt * 0.6;
    }
    if (this.sunSprite) this.sunSprite.scale.setScalar(this.sunGlowSize * (1 + Math.sin(this.time * 1.1) * 0.025));
    if (this.beacon) { const pulse = Math.pow(Math.max(0, Math.sin(this.time * 3)), 8); this.beacon.intensity = pulse * 3; this.beaconSprite.material.opacity = 0.15 + pulse * 0.85; }
    if (this.gateDisc) { this.gateDisc.rotation.z += dt * 0.4; this.gateDisc.material.opacity = 0.5 + Math.sin(this.time * 2) * 0.1; }
  }
  update(dt, view) {
    if (this.disposed) return;
    dt = Math.max(0, dt); this._animate(dt);
    if (view) {
      const p = view.shipPos, a = view.shipAngle || 0;
      if (this.ship && p) { this.ship.position.copy(p); this.ship.rotation.y = a; }
      if (p && view.follow !== false) {
        const zoom = Math.max(0.25, Math.min(5, view.zoom || 1)), sx = Math.sin(a), cz = Math.cos(a);
        this._desired.set(p.x - sx * 15 * zoom, p.y + 8.5 * zoom, p.z - cz * 15 * zoom);
        this.camera.position.lerp(this._desired, 1 - Math.exp(-dt * 5));
        this._look.set(p.x + sx * 4, p.y, p.z + cz * 4); this.camera.lookAt(this._look);
      }
    }
    this._render();
  }
  menuBackground(dt) {
    if (this.disposed) return;
    dt = Math.max(0, dt); this._animate(dt); this.menuTime += dt;
    if (this.showcase) {
      this._menuCenter.copy(this.showcase.position);
      const a = this.menuTime * 0.055 + 0.7, r = Math.max(28, this.showcaseRadius * 3.8);
      this.camera.position.set(this._menuCenter.x + Math.cos(a) * r, this._menuCenter.y + r * 0.38, this._menuCenter.z + Math.sin(a) * r);
      this.camera.lookAt(this._menuCenter);
      // The preview ship (title / ship-select screens) slowly orbits the
      // showcase planet so it flies past the camera instead of sitting
      // invisible at the origin.
      if (this.ship) {
        const sa = this.menuTime * 0.22, sr = this.showcaseRadius * 2.1;
        this.ship.position.set(
          this._menuCenter.x + Math.cos(sa) * sr,
          this._menuCenter.y + Math.sin(this.menuTime * 0.45) * 3,
          this._menuCenter.z + Math.sin(sa) * sr,
        );
        this.ship.rotation.set(0, -sa, 0);
      }
    }
    this._render();
  }
  _render() {
    if (this.contextLost) return;
    this.sky.position.copy(this.camera.position); this.stars.position.copy(this.camera.position);
    this.camera.updateMatrixWorld(); this.renderer.render(this.scene, this.camera);
  }
  project(v3) {
    this.camera.updateMatrixWorld(); this._projected.copy(v3).project(this.camera);
    this._relative.copy(v3).applyMatrix4(this.camera.matrixWorldInverse);
    const p = this._projected;
    return { x: (p.x * 0.5 + 0.5) * this.width, y: (-p.y * 0.5 + 0.5) * this.height, visible: this._relative.z < 0 && p.z >= -1 && p.z <= 1 && Math.abs(p.x) <= 1 && Math.abs(p.y) <= 1 };
  }
  resize(w, h) {
    if (this.disposed) return;
    this.width = Math.max(1, w); this.height = Math.max(1, h);
    this.camera.aspect = this.width / this.height; this.camera.updateProjectionMatrix(); this.renderer.setSize(this.width, this.height, false);
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas.removeEventListener('webglcontextlost', this._lost, false); this.canvas.removeEventListener('webglcontextrestored', this._restored, false);
    // Also releases camera-attached effects if the host forgot to clear them.
    release(this.scene); this.scene.clear(); this.renderer.dispose();
    this.spins.length = this.markers.length = 0; this.systemData = null; this.ship = this.system = null;
    delete this.scene.userData.camera;
  }
}
