export function buildShip(shipId, baseColor = 0x40d070, tintColor = 0xffffff) {
  const group = new THREE.Group();
  group.name = `ship-${shipId}`;
  const color = new THREE.Color(baseColor).multiply(new THREE.Color(tintColor));
  const hull = new THREE.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.28), metalness: 0.85, roughness: 0.4 });
  const strip = new THREE.MeshStandardMaterial({ color: 0x9be9ff, emissive: 0x42bfff, emissiveIntensity: 1.6, metalness: 0.6, roughness: 0.3 });
  const glass = new THREE.MeshStandardMaterial({ color: 0x071d30, emissive: 0x10334c, emissiveIntensity: 0.55, metalness: 0.65, roughness: 0.13 });
  const box = new THREE.BoxGeometry(1, 1, 1), sphere = new THREE.SphereGeometry(1, 16, 10);
  const add = (geo, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz);
    mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh;
  };
  const cone = (radius, length, material, x, y, z, sides = 12) => {
    const mesh = add(new THREE.ConeGeometry(radius, length, sides), material, x, y, z);
    mesh.rotation.x = Math.PI / 2; return mesh;
  };
  // Extruded planforms retain a sharp, readable silhouette from above.
  const wing = (points, material, y = 0) => {
    const s = new THREE.Shape(); s.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) s.lineTo(points[i][0], points[i][1]);
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    return add(geo, material, 0, y + 0.045, 0);
  };
  let noseZ = 1.5, rearZ = -1.4, span = 0.8, engines = [0];
  if (shipId === 'scout') {
    add(sphere, hull, 0, 0, -0.15, 0.24, 0.23, 1.15);
    cone(0.24, 1.05, hull, 0, 0, 1.05); noseZ = 1.575;
    wing([[-0.15, 0.4], [-1.08, -1.02], [-0.32, -0.75], [0.32, -0.75], [1.08, -1.02], [0.15, 0.4]], hull);
    add(sphere, glass, 0, 0.19, 0.2, 0.17, 0.14, 0.45);
    add(box, strip, 0, 0.235, -0.65, 0.07, 0.025, 0.5); span = 1.03;
  } else if (shipId === 'miner') {
    add(box, hull, 0, 0, -0.2, 0.9, 0.65, 1.7);
    engines = [-0.48, 0.48]; rearZ = -1.35; span = 1.08;
    for (const side of [-1, 1]) {
      add(box, dark, side * 0.82, -0.03, -0.2, 0.65, 0.64, 1.85);
      for (let z = -0.85; z < 0.6; z += 0.55) add(box, hull, side * 0.82, 0.04, z, 0.71, 0.69, 0.12);
      add(box, strip, side * 0.83, 0.37, -0.2, 0.35, 0.025, 1.2);
    }
    add(box, glass, 0, 0.22, 0.57, 0.68, 0.25, 0.28);
    cone(0.26, 0.8, dark, 0, -0.04, 1.08, 8);
    cone(0.12, 0.3, strip, 0, -0.04, 1.38, 8); noseZ = 1.53;
  } else if (shipId === 'fighter') {
    wing([[0, 1.5], [-0.46, 0.25], [-1.48, -1.1], [-0.25, -0.75], [0.25, -0.75], [1.48, -1.1], [0.46, 0.25]], hull);
    cone(0.4, 2.25, hull, 0, 0.02, 0.22, 4);
    add(sphere, glass, 0, 0.26, 0.1, 0.23, 0.13, 0.55);
    for (const side of [-1, 1]) {
      add(box, dark, side * 0.77, 0.06, 0.34, 0.13, 0.15, 1.5);
      add(box, strip, side * 0.77, 0.06, 1.1, 0.12, 0.12, 0.12);
      add(box, strip, side * 0.43, 0.12, -0.62, 0.08, 0.04, 0.48);
    }
    engines = [-0.3, 0.3]; rearZ = -1.1; span = 1.4;
  } else {
    add(sphere, hull, 0, 0, 0, 0.52, 0.34, 1.5);
    add(sphere, glass, 0, 0.28, 0.48, 0.34, 0.25, 0.48);
    wing([[-0.35, 0.32], [-0.98, -0.6], [-0.87, -1.07], [0.87, -1.07], [0.98, -0.6], [0.35, 0.32]], dark, -0.12);
    const antenna = add(new THREE.TorusGeometry(0.34, 0.035, 6, 24), strip, 0, 0.47, -0.6);
    antenna.rotation.x = Math.PI / 2;
    add(box, strip, 0, 0.32, -0.54, 0.08, 0.06, 0.5); span = 0.9;
  }
  // CylinderGeometry's axis is Y; turn the exhaust faces toward -Z.
  const exhaustGeo = new THREE.CylinderGeometry(0.17, 0.21, 0.22, 14);
  const discGeo = new THREE.CircleGeometry(0.145, 16);
  const glow = new THREE.MeshBasicMaterial({ color: 0x78dbff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  for (const x of engines) {
    const nozzle = add(exhaustGeo, dark, x, -0.04, rearZ + 0.06); nozzle.rotation.x = Math.PI / 2;
    add(discGeo, glow, x, -0.04, rearZ - 0.055);
  }
  for (const side of [-1, 1]) {
    const nav = new THREE.MeshStandardMaterial({ color: side < 0 ? 0xff3030 : 0x35ff80, emissive: side < 0 ? 0xff1010 : 0x10ff50, emissiveIntensity: 2 });
    add(sphere, nav, side * span, 0.09, -0.82, 0.055, 0.055, 0.055);
  }
  const anchor = new THREE.Object3D(); anchor.position.set(0, -0.04, rearZ - 0.08);
  const nose = new THREE.Object3D(); nose.position.z = noseZ;
  group.add(anchor, nose); group.userData.flameAnchor = anchor; group.userData.nose = nose;
  return group;
}
