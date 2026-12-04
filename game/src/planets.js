// The 3D system: every mesh the game shows — Helion, the 12 worlds with rings and moons,
// the ship, the Home Beacon station, anomalies, hazard clouds, the starfield and the storm
// front. All geometry is built from primitives with original colours; there are no assets.

import * as THREE from 'three';
import { STAR } from './config.js';

/** A soft radial glow texture, drawn once on a canvas and reused by sprites. */
function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.5)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

/** Build the ship: a dart fuselage, swept wings, a cockpit dome and an engine glow. */
export function buildShipMesh() {
  const group = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xdfe8f2, metalness: 0.7, roughness: 0.35 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xffb454, metalness: 0.6, roughness: 0.4, emissive: 0x331a00 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x5eeaff, metalness: 0.2, roughness: 0.1, emissive: 0x0a3a44 });

  const fuselage = new THREE.Mesh(new THREE.ConeGeometry(1.1, 5.2, 12), hullMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.rotation.z = 0;
  fuselage.position.z = 0.4;
  group.add(fuselage);

  const wingGeo = new THREE.BoxGeometry(4.6, 0.18, 1.9);
  const wings = new THREE.Mesh(wingGeo, accentMat);
  wings.position.set(0, -0.1, -1.2);
  group.add(wings);

  const tailGeo = new THREE.BoxGeometry(0.18, 1.6, 1.2);
  const tail = new THREE.Mesh(tailGeo, accentMat);
  tail.position.set(0, 0.7, -1.6);
  group.add(tail);

  const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), glassMat);
  cockpit.scale.set(1, 0.7, 1.6);
  cockpit.position.set(0, 0.55, 1.1);
  group.add(cockpit);

  const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.8, 1.1, 12), accentMat);
  engine.rotation.x = Math.PI / 2;
  engine.position.set(0, 0, -2.4);
  group.add(engine);

  const glowTex = makeGlowTexture();
  const engineGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x7dd8ff, transparent: true, opacity: 0.9, depthWrite: false,
  }));
  engineGlow.scale.set(2.4, 2.4, 1);
  engineGlow.position.set(0, 0, -3.4);
  engineGlow.name = 'engineGlow';
  group.add(engineGlow);

  group.traverse((child) => { child.castShadow = false; });
  return group;
}

/** Build one planet: a shaded sphere, an optional ring, and a small moon. */
function buildPlanetMesh(THREE, planet, glowTex) {
  const group = new THREE.Group();
  const material = new THREE.MeshStandardMaterial({
    color: planet.color, roughness: 0.9, metalness: 0.05,
    emissive: planet.color, emissiveIntensity: 0.08,
  });
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(planet.radius, 32, 24), material);
  group.add(sphere);

  // A lighter polar cap and a darker belt, so worlds read as places at a glance.
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(planet.radius * 0.55, 16, 12, 0, Math.PI * 2, 0, 0.7),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.25 }),
  );
  cap.position.y = planet.radius * 0.72;
  group.add(cap);

  if (planet.ring) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(planet.radius * 1.35, planet.radius * 2.1, 48),
      new THREE.MeshStandardMaterial({
        color: 0xcfe8ff, roughness: 0.7, metalness: 0.2, transparent: true, opacity: 0.55, side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);
  }

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(Math.max(0.7, planet.radius * 0.16), 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xb8c4d0, roughness: 1 }),
  );
  moon.position.set(planet.radius * 1.9, planet.radius * 0.5, 0);
  moon.name = 'moon';
  group.add(moon);

  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: planet.color, transparent: true, opacity: 0.16, depthWrite: false,
  }));
  halo.scale.set(planet.radius * 4.4, planet.radius * 4.4, 1);
  group.add(halo);
  return group;
}

/** The Home Beacon: a ring station with a docking spine and blinking lights. */
function buildStationMesh(THREE, glowTex) {
  const group = new THREE.Group();
  const hull = new THREE.MeshStandardMaterial({ color: 0x9fb4c8, metalness: 0.8, roughness: 0.35 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(5, 1.1, 12, 40), hull);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 7, 12), hull);
  spine.rotation.x = Math.PI / 2;
  group.add(spine);
  const beacon = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0x7dff9e, transparent: true, opacity: 0.9, depthWrite: false,
  }));
  beacon.scale.set(9, 9, 1);
  beacon.name = 'beaconLight';
  group.add(beacon);
  const dish = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.4, 12, 1, true), new THREE.MeshStandardMaterial({
    color: 0xdfe8f2, metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide,
  }));
  dish.rotation.x = -Math.PI / 2.4;
  dish.position.set(0, 1.8, 2.4);
  group.add(dish);
  return group;
}

/** A field of 2,400 stars on a far shell, plus a faint milky band. */
function buildStarfield(THREE) {
  const count = 2400;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [[1, 1, 1], [0.7, 0.85, 1], [1, 0.9, 0.7], [0.8, 0.7, 1]];
  for (let i = 0; i < count; i += 1) {
    const radius = 900 + Math.random() * 700;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.35;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    const tint = palette[i % palette.length];
    const brightness = 0.5 + Math.random() * 0.5;
    colors[i * 3] = tint[0] * brightness;
    colors[i * 3 + 1] = tint[1] * brightness;
    colors[i * 3 + 2] = tint[2] * brightness;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const material = new THREE.PointsMaterial({ size: 1.8, vertexColors: true, sizeAttenuation: false, transparent: true, opacity: 0.95 });
  return new THREE.Points(geometry, material);
}

/** Build every mesh for the system at once; render.js places them each frame. */
export function createSystemMeshes(state) {
  const glowTex = makeGlowTexture();
  const group = new THREE.Group();

  const star = new THREE.Mesh(
    new THREE.SphereGeometry(STAR.radius, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xffd76a }),
  );
  group.add(star);
  const starGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex, color: 0xffb454, transparent: true, opacity: 0.85, depthWrite: false,
  }));
  starGlow.scale.set(STAR.radius * 7, STAR.radius * 7, 1);
  group.add(starGlow);

  const planetMeshes = state.planets.map((planet) => {
    const mesh = buildPlanetMesh(THREE, planet, glowTex);
    group.add(mesh);
    return mesh;
  });

  const station = buildStationMesh(THREE, glowTex);
  group.add(station);

  const ship = buildShipMesh();
  group.add(ship);

  const anomalyMeshes = state.anomalies.map((anomaly) => {
    const color = anomaly.kind === 'boon' ? 0x7dff9e : 0xff5d5d;
    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.2, 1),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.7, transparent: true, opacity: 0.75, wireframe: true }),
    );
    mesh.position.set(anomaly.x, 0, anomaly.z);
    group.add(mesh);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color, transparent: true, opacity: 0.5, depthWrite: false,
    }));
    glow.scale.set(14, 14, 1);
    glow.position.set(anomaly.x, 0, anomaly.z);
    group.add(glow);
    return { mesh, glow };
  });

  const hazardMeshes = state.hazards.map((hazard) => {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(hazard.r, 20, 14),
      new THREE.MeshBasicMaterial({ color: hazard.def.color, transparent: true, opacity: 0.1, depthWrite: false }),
    );
    mesh.position.set(hazard.x, 0, hazard.z);
    group.add(mesh);
    return mesh;
  });

  // The storm front: a huge translucent shell that closes in from the edge.
  const stormShell = new THREE.Mesh(
    new THREE.SphereGeometry(1, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0xff7a3c, transparent: true, opacity: 0.07, side: THREE.BackSide, depthWrite: false }),
  );
  stormShell.visible = false;
  group.add(stormShell);

  // Thrust particles: one Points cloud, recycled every frame behind the engine.
  const thrustCount = 160;
  const thrustPositions = new Float32Array(thrustCount * 3);
  const thrustGeometry = new THREE.BufferGeometry();
  thrustGeometry.setAttribute('position', new THREE.BufferAttribute(thrustPositions, 3));
  const thrustPoints = new THREE.Points(thrustGeometry, new THREE.PointsMaterial({
    color: 0x9fd8ff, size: 1.6, transparent: true, opacity: 0.9, depthWrite: false,
  }));
  thrustPoints.frustumCulled = false;
  group.add(thrustPoints);

  const starfield = buildStarfield(THREE);
  group.add(starfield);

  return {
    group, star, starGlow, planetMeshes, station, ship, anomalyMeshes, hazardMeshes,
    stormShell, thrustPoints, thrustPositions, thrustCount,
    thrustLife: new Float32Array(thrustCount),
    thrustSeed: Array.from({ length: thrustCount }, (_, i) => i),
  };
}

/** Move every mesh to match the live state; called once per rendered frame. */
export function updateSystemMeshes(meshes, state, dt, time) {
  const ship = state.ship;
  for (let i = 0; i < state.planets.length; i += 1) {
    const planet = state.planets[i];
    const mesh = meshes.planetMeshes[i];
    mesh.position.set(planet.x, 0, planet.z);
    mesh.rotation.y += dt * 0.05;
    const moon = mesh.getObjectByName('moon');
    if (moon) {
      const angle = time * 0.25 + i;
      moon.position.set(Math.cos(angle) * planet.radius * 1.9, planet.radius * 0.5, Math.sin(angle) * planet.radius * 1.9);
    }
  }
  meshes.station.position.set(state.station.x, 0, state.station.z);
  meshes.station.rotation.y += dt * 0.15;

  // The ship: position in the plane, nose along its heading, gentle banking in turns.
  // The nose is built pointing +Z, and a rotation.y of φ points +Z at (sin φ, 0, cos φ),
  // so φ = π/2 − heading aims the nose along (cos heading, 0, sin heading).
  const shipMesh = meshes.ship;
  shipMesh.position.set(ship.x, 0, ship.z);
  shipMesh.rotation.y = Math.PI / 2 - ship.heading;
  shipMesh.rotation.z = ship.thrusting ? -0.08 : 0;
  const glow = shipMesh.getObjectByName('engineGlow');
  if (glow) glow.material.opacity = ship.thrusting ? 0.95 : 0.35;

  // Thrust particles spray backwards from the engine while burning.
  const positions = meshes.thrustPositions;
  const life = meshes.thrustLife;
  for (let i = 0; i < meshes.thrustCount; i += 1) {
    if (ship.thrusting && life[i] <= 0) {
      life[i] = 0.5 + Math.random() * 0.3;
      const back = ship.heading + Math.PI;
      positions[i * 3] = ship.x + Math.cos(back) * 3 + (Math.random() - 0.5) * 1.2;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 0.8;
      positions[i * 3 + 2] = ship.z + Math.sin(back) * 3 + (Math.random() - 0.5) * 1.2;
    }
    if (life[i] > 0) {
      life[i] -= dt;
      const back = ship.heading + Math.PI;
      positions[i * 3] += Math.cos(back) * 14 * dt;
      positions[i * 3 + 2] += Math.sin(back) * 14 * dt;
    } else {
      positions[i * 3 + 1] = -999;
    }
  }
  meshes.thrustPoints.geometry.attributes.position.needsUpdate = true;

  // Anomalies pulse; triggered ones fade out.
  for (let i = 0; i < state.anomalies.length; i += 1) {
    const anomaly = state.anomalies[i];
    const pair = meshes.anomalyMeshes[i];
    const pulse = 1 + Math.sin(time * 2 + i) * 0.15;
    pair.mesh.scale.setScalar(anomaly.triggered ? 0.01 : pulse);
    pair.mesh.rotation.y += dt * 0.6;
    pair.glow.material.opacity = anomaly.triggered ? 0 : 0.4 + Math.sin(time * 2 + i) * 0.12;
  }
  for (let i = 0; i < state.hazards.length; i += 1) {
    const mesh = meshes.hazardMeshes[i];
    mesh.material.opacity = 0.08 + Math.sin(time * 1.4 + i * 1.7) * 0.03;
  }

  // The storm shell closes in and turns the sky orange while it rages.
  if (state.stormActive) {
    meshes.stormShell.visible = true;
    meshes.stormShell.scale.setScalar(Math.max(1, state.stormFront));
    meshes.stormShell.material.opacity = 0.06 + Math.sin(time * 3) * 0.02;
  } else {
    meshes.stormShell.visible = false;
  }
}
