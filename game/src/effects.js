import { makeRng } from './util.js';
import { glowTexture } from './textures.js';

export class Effects {
  constructor(scene) {
    this.scene = scene; this.live = []; this.time = 0; this.rng = makeRng(0xefa192);
    this.boosting = false; this.thrustActive = false; this.power = 1;
    this.thrust = this.streaks = this.flame = this.light = null;
    this.streakData = new Float32Array(80 * 4);
    for (let i = 0; i < 80; i++) this._resetStreak(i, true);
    this.sprite = null;
    this._ensureThrust(); this._ensureStreaks();
  }
  _ensureThrust() {
    if (this.thrust) return;
    this.thrust = new THREE.Group(); this.thrust.visible = false;
    const mat = new THREE.MeshBasicMaterial({ color: 0x65ceff, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.19, 1, 12, 1, true), mat);
    cone.rotation.x = -Math.PI / 2; cone.position.z = -0.5;
    this.flame = cone; this.thrust.add(cone);
    this.light = new THREE.PointLight(0x60cfff, 1.5, 5); this.thrust.add(this.light);
  }
  _ensureStreaks() {
    if (this.streaks) return;
    const positions = new Float32Array(80 * 6);
    this.streaks = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x9ddaff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.streaks.geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    this.streaks.frustumCulled = false; this.streaks.visible = false;
    // The renderer advertises its camera via scene.userData.camera. Other
    // hosts can set that same field; without a camera streaks stay hidden.
  }
  _resetStreak(i, initial = false) {
    const k = i * 4, a = this.rng() * Math.PI * 2, r = 7 + this.rng() * 22;
    this.streakData[k] = Math.cos(a) * r; this.streakData[k + 1] = Math.sin(a) * r;
    this.streakData[k + 2] = initial ? -100 + this.rng() * 105 : -100;
    this.streakData[k + 3] = 2 + this.rng() * 8;
  }
  explosion(pos, color, scale = 1) {
    scale = Math.max(0.01, scale);
    this.burst(pos, color, 56, 15 * scale);
    if (!this.sprite) this.sprite = glowTexture([255, 255, 255]);
    const obj = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.sprite, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    obj.position.copy(pos); obj.scale.setScalar(5 * scale); this.scene.add(obj);
    this.live.push({ obj, age: 0, life: 0.55, kind: 'flash', scale: 5 * scale });
  }
  burst(pos, color, count = 24, speed = 12) {
    count = Math.max(0, Math.floor(count));
    const p = new Float32Array(count * 3), v = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const y = this.rng() * 2 - 1, a = this.rng() * Math.PI * 2, r = Math.sqrt(1 - y * y);
      const s = speed * (0.3 + this.rng() * 0.7), k = i * 3;
      v[k] = Math.cos(a) * r * s; v[k + 1] = y * s; v[k + 2] = Math.sin(a) * r * s;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage));
    const obj = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.25, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    obj.position.copy(pos); obj.frustumCulled = false; this.scene.add(obj);
    this.live.push({ obj, age: 0, life: 0.7 + this.rng() * 0.35, v, kind: 'particles' });
  }
  scanRing(pos, maxRadius, color) {
    const obj = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 96), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false }));
    obj.rotation.x = -Math.PI / 2; obj.position.copy(pos); obj.scale.setScalar(0.01); this.scene.add(obj);
    this.live.push({ obj, age: 0, life: 1.5, radius: Math.max(0.01, maxRadius), kind: 'ring' });
  }
  setThrust(anchorObj, active, power = 1) {
    if (active && anchorObj) this._ensureThrust();
    this.thrustActive = !!active && !!anchorObj; this.power = Math.max(0, power);
    if (!this.thrust) return;
    if (anchorObj && this.thrust.parent !== anchorObj) anchorObj.add(this.thrust);
    this.thrust.visible = this.thrustActive;
  }
  setBoost(active) { this.boosting = !!active; if (active) this._ensureStreaks(); }
  update(dt) {
    dt = Math.max(0, dt); this.time += dt;
    if (this.thrustActive) {
      const length = (0.65 + this.power * 1.5) * (0.88 + 0.12 * Math.sin(this.time * 91));
      this.flame.scale.y = length; this.flame.position.z = -length * 0.5;
      this.light.intensity = (1 + this.power) * (0.9 + 0.1 * Math.sin(this.time * 71));
    }
    const camera = this.scene.userData.camera;
    if (camera && this.streaks && this.streaks.parent !== camera) camera.add(this.streaks);
    if (this.streaks) this.streaks.visible = this.boosting && !!camera;
    if (this.streaks && this.streaks.visible) {
      const p = this.streaks.geometry.attributes.position.array;
      for (let i = 0; i < 80; i++) {
        const k = i * 4, j = i * 6; this.streakData[k + 2] += dt * 95;
        if (this.streakData[k + 2] > 6) this._resetStreak(i);
        p[j] = p[j + 3] = this.streakData[k]; p[j + 1] = p[j + 4] = this.streakData[k + 1];
        p[j + 2] = this.streakData[k + 2]; p[j + 5] = p[j + 2] - this.streakData[k + 3];
      }
      this.streaks.geometry.attributes.position.needsUpdate = true;
    }
    for (let i = this.live.length - 1; i >= 0; i--) {
      const e = this.live[i]; e.age += dt;
      if (e.age >= e.life) { this._remove(e); this.live.splice(i, 1); continue; }
      const t = e.age / e.life; e.obj.material.opacity = 1 - t;
      if (e.kind === 'particles') {
        const p = e.obj.geometry.attributes.position.array;
        for (let j = 0; j < p.length; j++) p[j] += e.v[j] * dt;
        e.obj.geometry.attributes.position.needsUpdate = true;
      } else if (e.kind === 'ring') e.obj.scale.setScalar(Math.max(0.01, e.radius * t));
      else e.obj.scale.setScalar(e.scale * (1 + t * 1.5));
    }
  }
  _remove(e) { e.obj.removeFromParent(); if (e.obj.geometry) e.obj.geometry.dispose(); e.obj.material.dispose(); }
  clear() {
    for (const e of this.live) this._remove(e);
    this.live.length = 0; this.thrustActive = this.boosting = false;
    if (this.thrust) {
      this.thrust.removeFromParent(); this.flame.geometry.dispose(); this.flame.material.dispose(); this.light.dispose();
    }
    if (this.streaks) {
      this.streaks.removeFromParent(); this.streaks.geometry.dispose(); this.streaks.material.dispose();
    }
    this.thrust = this.streaks = this.flame = this.light = null;
    if (this.sprite) { this.sprite.dispose(); this.sprite = null; }
  }
}
