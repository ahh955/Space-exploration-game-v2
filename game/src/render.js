// render.js — Three.js scene for Nusantara Reach III: starfield, nebula,
// planets with rings and moons, station, jump gate and the player's ship.

function buildShipMesh(state) {
  const ship = selectShip(state.shipId);
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: ship.color, metalness: 0.55, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: ship.accent, metalness: 0.4, roughness: 0.4, emissive: ship.accent, emissiveIntensity: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x222831, metalness: 0.7, roughness: 0.4 });
  const nose = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.6, 8), hullMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = 2.6;
  group.add(nose);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.95, 4.4, 8), hullMat);
  body.rotation.x = Math.PI / 2;
  body.position.z = -0.6;
  group.add(body);
  const wingGeo = new THREE.BoxGeometry(5.6, 0.22, 2.2);
  const wings = new THREE.Mesh(wingGeo, darkMat);
  wings.position.z = -1.4;
  group.add(wings);
  const tipGeo = new THREE.BoxGeometry(0.5, 0.3, 2.4);
  const tipL = new THREE.Mesh(tipGeo, accentMat); tipL.position.set(-2.9, 0, -1.4); group.add(tipL);
  const tipR = new THREE.Mesh(tipGeo, accentMat); tipR.position.set(2.9, 0, -1.4); group.add(tipR);
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 8), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, metalness: 0.2, roughness: 0.1, emissive: 0x2a6a9a, emissiveIntensity: 0.5 }));
  canopy.scale.set(1, 0.55, 1.6);
  canopy.position.set(0, 0.75, 1.4);
  group.add(canopy);
  const engineGeo = new THREE.CylinderGeometry(0.85, 1.05, 1.1, 10);
  const engine = new THREE.Mesh(engineGeo, darkMat);
  engine.rotation.x = Math.PI / 2;
  engine.position.z = -3.1;
  group.add(engine);
  const glowMat = new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.9 });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.8, 12), glowMat);
  glow.position.z = -3.7;
  glow.rotation.y = Math.PI;
  group.add(glow);
  group.userData.glow = glow;
  group.scale.setScalar(1.35);
  return group;
}

function buildPlanetMesh(planet, seed) {
  const geo = new THREE.SphereGeometry(planet.radius, 40, 28);
  const mat = new THREE.MeshStandardMaterial({ map: paintPlanetTexture(planet, seed), roughness: 0.9, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(planet.x, 0, planet.z);
  mesh.rotation.z = 0.18;
  const group = new THREE.Group();
  group.add(mesh);
  if (planet.type === 'ringed') {
    const ringGeo = new THREE.RingGeometry(planet.radius * 1.35, planet.radius * 2.1, 48);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xe8c890, transparent: true, opacity: 0.75, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2 - 0.35;
    ring.rotation.y = 0.2;
    group.add(ring);
  }
  // Surface-site beacons: glowing markers the player flies to.
  const beaconGeo = new THREE.SphereGeometry(1.6, 8, 8);
  const beaconMat = new THREE.MeshBasicMaterial({ color: planet.relic ? 0xffd23f : 0x66e0ff });
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(beaconGeo, beaconMat);
    const a = (i / 3) * Math.PI * 2 + 0.4;
    b.position.set(planet.x + Math.cos(a) * planet.radius * 0.92, planet.radius * 0.45, planet.z + Math.sin(a) * planet.radius * 0.92);
    group.add(b);
  }
  group.userData.planetMesh = mesh;
  return group;
}

function buildStationMesh(station) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xb8c4d0, metalness: 0.8, roughness: 0.3 });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 16, 12), mat);
  hub.rotation.z = Math.PI / 2;
  group.add(hub);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(10, 1.4, 8, 24), new THREE.MeshStandardMaterial({ color: 0xffd23f, metalness: 0.6, roughness: 0.4, emissive: 0xffd23f, emissiveIntensity: 0.3 }));
  ring.rotation.y = Math.PI / 2;
  group.add(ring);
  const panelMat = new THREE.MeshStandardMaterial({ color: 0x2a6fd2, metalness: 0.5, roughness: 0.4 });
  for (let i = 0; i < 2; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(2, 14, 6), panelMat);
    panel.position.set(0, i === 0 ? 11 : -11, 0);
    group.add(panel);
  }
  const light = new THREE.Mesh(new THREE.SphereGeometry(1.2, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff5a5a }));
  light.position.set(8.5, 0, 0);
  group.add(light);
  group.position.set(station.x, 0, station.z);
  group.scale.setScalar(1.1);
  return group;
}

function buildJumpGate(gate) {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a7ff0, metalness: 0.7, roughness: 0.3, emissive: 0x4a3fd2, emissiveIntensity: 0.55 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(16, 2.2, 10, 32), mat);
  group.add(ring);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(15, 32), new THREE.MeshBasicMaterial({ color: 0x66e0ff, transparent: true, opacity: 0.22, side: THREE.DoubleSide }));
  group.add(disc);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const node = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd23f }));
    node.position.set(Math.cos(a) * 16, Math.sin(a) * 16, 0);
    group.add(node);
  }
  group.position.set(gate.x, 0, gate.z);
  group.userData.disc = disc;
  return group;
}

function buildAsteroidMesh(rock, seed) {
  const rng = mulberry32(seed + Math.floor(rock.x * 7 + rock.z * 13));
  const geo = new THREE.DodecahedronGeometry(rock.radius, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const s = 0.9 + rng() * 0.2;
    pos.setXYZ(i, pos.getX(i) * s, pos.getY(i) * s, pos.getZ(i) * s);
  }
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ color: 0x8a7a68, roughness: 1, metalness: 0.05 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(rock.x, 0, rock.z);
  mesh.rotation.set(rng() * 3, rng() * 3, rng() * 3);
  return mesh;
}

function buildStarfield(scene, seed) {
  const rng = mulberry32(seed + 999);
  const count = 1400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 700 + rng() * 500;
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = (rng() - 0.35) * 500;
    positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    const c = rng();
    const col = c < 0.7 ? [1, 1, 1] : (c < 0.85 ? [1, 0.85, 0.6] : [0.65, 0.8, 1]);
    const b = 0.5 + rng() * 0.5;
    colors[i * 3] = col[0] * b; colors[i * 3 + 1] = col[1] * b; colors[i * 3 + 2] = col[2] * b;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({ size: 2.4, vertexColors: true, map: paintStarSprite(), transparent: true, depthWrite: false, sizeAttenuation: true });
  const stars = new THREE.Points(geo, mat);
  scene.add(stars);
  return stars;
}

function buildNebula(scene, seed) {
  const hues = [265, 190, 25, 320, 150];
  const group = new THREE.Group();
  for (let i = 0; i < hues.length; i++) {
    const tex = paintNebulaTexture(seed + i * 31, hues[i]);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false });
    const sprite = new THREE.Sprite(mat);
    const a = (i / hues.length) * Math.PI * 2 + 0.5;
    sprite.position.set(Math.cos(a) * 520, -120 + i * 40, Math.sin(a) * 520);
    sprite.scale.setScalar(620);
    group.add(sprite);
  }
  scene.add(group);
  return group;
}

function buildSystemScene(render, state) {
  const sys = generateStarSystem(state.systemIndex, state.seed);
  state.world.system = sys;
  if (render.systemGroup) {
    render.scene.remove(render.systemGroup);
    render.systemGroup.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
  }
  const group = new THREE.Group();
  render.systemGroup = group;
  const star = new THREE.Mesh(new THREE.SphereGeometry(34, 24, 18), new THREE.MeshBasicMaterial({ color: sys.starColor }));
  star.position.set(sys.starX, -30, sys.starZ);
  group.add(star);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: paintGlowTexture('rgba(255,200,120,0.9)'), transparent: true, depthWrite: false }));
  starGlow.position.copy(star.position);
  starGlow.scale.setScalar(260);
  group.add(starGlow);
  render.planetMeshes = [];
  for (let i = 0; i < sys.planets.length; i++) {
    const pm = buildPlanetMesh(sys.planets[i], state.seed);
    render.planetMeshes.push(pm);
    group.add(pm);
  }
  render.moonMeshes = [];
  for (let i = 0; i < sys.moons.length; i++) {
    const m = sys.moons[i];
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(m.radius, 18, 12), new THREE.MeshStandardMaterial({ color: 0x9aa5b1, roughness: 1 }));
    mesh.position.set(m.x, 0, m.z);
    render.moonMeshes.push(mesh);
    group.add(mesh);
  }
  render.rockMeshes = [];
  for (let i = 0; i < sys.asteroids.length; i++) {
    const rm = buildAsteroidMesh(sys.asteroids[i], state.seed);
    render.rockMeshes.push(rm);
    group.add(rm);
  }
  render.station = buildStationMesh(sys.station);
  group.add(render.station);
  render.gate = buildJumpGate(sys.gate);
  group.add(render.gate);
  render.scene.add(group);
  return sys;
}

function renderScene(render, state, dt) {
  const ship = state.ship;
  const cam = render.camera;
  const backX = Math.cos(ship.heading) * -1, backZ = Math.sin(ship.heading) * -1;
  const targetX = ship.x + backX * 15;
  const targetZ = ship.z + backZ * 15;
  cam.position.x += (targetX - cam.position.x) * Math.min(1, dt * 5);
  cam.position.z += (targetZ - cam.position.z) * Math.min(1, dt * 5);
  cam.position.y += (10.5 - cam.position.y) * Math.min(1, dt * 5);
  cam.lookAt(ship.x + Math.cos(ship.heading) * 26, 0, ship.z + Math.sin(ship.heading) * 26);
  render.shipMesh.position.set(ship.x, 0, ship.z);
  render.shipMesh.rotation.y = -ship.heading - Math.PI / 2;
  const banking = -(state.steerInput || 0) * 0.45;
  render.shipMesh.rotation.z += (banking - render.shipMesh.rotation.z) * Math.min(1, dt * 6);
  const glow = render.shipMesh.userData.glow;
  if (glow) glow.material.opacity = state.thrusting ? 0.95 : 0.35;
  for (let i = 0; i < render.planetMeshes.length; i++) {
    render.planetMeshes[i].userData.planetMesh.rotation.y += dt * 0.03;
  }
  if (render.gate) {
    render.gate.rotation.z += dt * 0.25;
    const pulse = 0.18 + 0.08 * Math.sin(state.elapsed * 3);
    render.gate.userData.disc.material.opacity = pulse;
  }
  if (render.station) render.station.rotation.y += dt * 0.12;
  for (let i = 0; i < render.rockMeshes.length; i++) {
    render.rockMeshes[i].rotation.y += dt * 0.15;
    render.rockMeshes[i].rotation.x += dt * 0.06;
  }
  render.renderer.render(render.scene, cam);
}

function drawRadar(render, state) {
  const cv = render.radarCtx;
  if (!cv) return;
  const W = 220, H = 220;
  cv.clearRect(0, 0, W, H);
  cv.fillStyle = 'rgba(6,20,34,0.85)';
  cv.fillRect(0, 0, W, H);
  cv.strokeStyle = '#2a6f8f';
  cv.lineWidth = 2;
  cv.strokeRect(1, 1, W - 2, H - 2);
  const scale = W / 900;
  const cx = W / 2, cy = H / 2;
  function plot(x, z) { return [cx + x * scale, cy + z * scale]; }
  const sys = state.world.system;
  for (let i = 0; i < sys.planets.length; i++) {
    const p = sys.planets[i];
    const pos = plot(p.x, p.z);
    cv.fillStyle = p.relic ? '#ffd23f' : '#3f8fd2';
    cv.beginPath(); cv.arc(pos[0], pos[1], Math.max(4, p.radius * scale * 2), 0, Math.PI * 2); cv.fill();
    cv.fillStyle = '#ffffff';
    cv.font = 'bold 13px Arial';
    cv.fillText(p.name, Math.min(pos[0] + 7, W - 62), pos[1] + 4);
  }
  const gp = plot(sys.gate.x, sys.gate.z);
  cv.strokeStyle = '#c56cf0'; cv.lineWidth = 2;
  cv.beginPath(); cv.arc(gp[0], gp[1], 7, 0, Math.PI * 2); cv.stroke();
  cv.fillStyle = '#c56cf0'; cv.font = 'bold 12px Arial'; cv.fillText('GATE', Math.min(gp[0] + 9, W - 46), gp[1] + 4);
  const sp = plot(sys.station.x, sys.station.z);
  cv.fillStyle = '#2ed573';
  cv.fillRect(sp[0] - 4, sp[1] - 4, 8, 8);
  cv.fillText('STATION', Math.min(sp[0] + 9, W - 62), sp[1] + 4);
  for (let i = 0; i < sys.asteroids.length; i++) {
    const a = sys.asteroids[i];
    if (a.mined >= a.ore) continue;
    const pos = plot(a.x, a.z);
    cv.fillStyle = '#8a7a68';
    cv.fillRect(pos[0] - 2, pos[1] - 2, 4, 4);
  }
  const sh = plot(state.ship.x, state.ship.z);
  cv.fillStyle = '#37d67a';
  cv.beginPath(); cv.arc(sh[0], sh[1], 6, 0, Math.PI * 2); cv.fill();
  cv.strokeStyle = '#ffffff'; cv.lineWidth = 2;
  cv.beginPath(); cv.arc(sh[0], sh[1], 9, 0, Math.PI * 2); cv.stroke();
}
