// effects.js — particles, scan beam and flashes for Nusantara Reach III.
// All effects are Three.js objects added to the scene, pooled per frame.

function spawnThrustParticles(fx, scene, x, y, z, heading, color) {
  for (let i = 0; i < 3; i++) {
    const p = fx.pool.pop();
    if (!p) break;
    p.mesh.visible = true;
    const back = heading + Math.PI;
    p.mesh.position.set(
      x + Math.cos(back) * 3.2 + (Math.random() - 0.5) * 1.2,
      y - 0.4,
      z + Math.sin(back) * 3.2 + (Math.random() - 0.5) * 1.2);
    p.life = 0.5 + Math.random() * 0.3;
    p.maxLife = p.life;
    p.mesh.material.color.setHex(color);
    p.mesh.scale.setScalar(0.9 + Math.random() * 0.8);
    p.vx = Math.cos(back) * 14; p.vz = Math.sin(back) * 14;
    fx.active.push(p);
  }
}

function spawnScanBeam(fx, scene, from, to) {
  if (fx.beam) { fx.beam.visible = true; }
  const midX = (from.x + to.x) / 2, midZ = (from.z + to.z) / 2;
  const len = distance2D(from.x, from.z, to.x, to.z);
  fx.beam.position.set(midX, 1.5, midZ);
  fx.beam.scale.set(1, 1, len);
  fx.beam.lookAt(to.x, 1.5, to.z);
  fx.beam.rotation.x = 0;
  fx.beam.rotation.z = 0;
  fx.beam.rotation.y = -angleTo(from.x, from.z, to.x, to.z) + Math.PI / 2;
  fx.beamTime = 1;
}

function spawnExplosionBurst(fx, scene, x, z, color) {
  for (let i = 0; i < 14; i++) {
    const p = fx.pool.pop();
    if (!p) break;
    p.mesh.visible = true;
    p.mesh.position.set(x, 0, z);
    p.life = 0.7 + Math.random() * 0.5;
    p.maxLife = p.life;
    p.mesh.material.color.setHex(color);
    p.mesh.scale.setScalar(1.2 + Math.random() * 1.4);
    const a = Math.random() * Math.PI * 2;
    p.vx = Math.cos(a) * (8 + Math.random() * 16);
    p.vz = Math.sin(a) * (8 + Math.random() * 16);
    fx.active.push(p);
  }
}

function spawnSparkleRing(fx, scene, x, z, color) {
  for (let i = 0; i < 10; i++) {
    const p = fx.pool.pop();
    if (!p) break;
    const a = (i / 10) * Math.PI * 2;
    p.mesh.visible = true;
    p.mesh.position.set(x + Math.cos(a) * 6, 1, z + Math.sin(a) * 6);
    p.life = 0.9; p.maxLife = 0.9;
    p.mesh.material.color.setHex(color);
    p.mesh.scale.setScalar(1.1);
    p.vx = Math.cos(a) * 5; p.vz = Math.sin(a) * 5;
    fx.active.push(p);
  }
}

function updateEffects(fx, dt) {
  for (let i = fx.active.length - 1; i >= 0; i--) {
    const p = fx.active[i];
    p.life -= dt;
    if (p.life <= 0) {
      p.mesh.visible = false;
      fx.pool.push(p);
      fx.active.splice(i, 1);
      continue;
    }
    p.mesh.position.x += p.vx * dt;
    p.mesh.position.z += p.vz * dt;
    p.mesh.scale.setScalar(Math.max(0.1, p.life / p.maxLife * 1.6));
  }
  if (fx.beam && fx.beamTime > 0) {
    fx.beamTime -= dt * 0.8;
    fx.beam.material.opacity = Math.max(0, fx.beamTime) * 0.55;
    if (fx.beamTime <= 0) fx.beam.visible = false;
  }
}

function spawnJumpFlash(fx, scene, x, z) {
  spawnExplosionBurst(fx, scene, x, z, 0xc56cf0);
  spawnSparkleRing(fx, scene, x, z, 0x66e0ff);
}

function buildEffectPool(scene) {
  const pool = [];
  const geo = new THREE.SphereGeometry(0.55, 6, 6);
  for (let i = 0; i < 90; i++) {
    const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.visible = false;
    scene.add(mesh);
    pool.push({ mesh: mesh, life: 0, maxLife: 1, vx: 0, vz: 0 });
  }
  const beamGeo = new THREE.CylinderGeometry(0.5, 1.6, 1, 10, 1, true);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false });
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.visible = false;
  scene.add(beam);
  return { pool: pool, active: [], beam: beam, beamTime: 0 };
}
