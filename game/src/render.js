// The renderer: a Three.js WebGL 2 scene, a chase camera behind the ship, and the
// projection helper the HUD uses to pin threat labels and floating numbers to the world.
// The game logic never touches Three.js; this file only paints the world's state.

import * as THREE from 'three';
import { createSystemMeshes, updateSystemMeshes } from './planets.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

/**
 * Build the renderer on `canvas`: scene, lights, camera and the system meshes.
 * Returns the controls main.js and the HUD use each frame.
 */
export function createRenderer(canvas, state) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x04060f, 1);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x04060f, 0.0016);

  const ambient = new THREE.AmbientLight(0x8899bb, 0.55);
  scene.add(ambient);
  const starLight = new THREE.PointLight(0xffe0a0, 2.6, 0, 0);
  starLight.position.set(0, 0, 0);
  scene.add(starLight);
  const fill = new THREE.DirectionalLight(0x5eeaff, 0.35);
  fill.position.set(120, 200, -80);
  scene.add(fill);

  const meshes = createSystemMeshes(state);
  scene.add(meshes.group);

  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 3000);
  camera.position.set(0, 40, 90);

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  resize();

  const projected = new THREE.Vector3();
  /** Map a world x/z point to canvas pixels; visible is false when behind the camera. */
  function project(x, z) {
    projected.set(x, 0, z).project(camera);
    const visible = projected.z < 1;
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    return {
      x: (projected.x * 0.5 + 0.5) * width,
      y: (-projected.y * 0.5 + 0.5) * height,
      visible,
    };
  }

  /** Click on the canvas to world x/z on the system's plane, for targeting. */
  function screenToGround(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(nx, ny), camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, hit)) return { x: hit.x, z: hit.z };
    return null;
  }

  /** Chase camera: behind and above the ship, looking ahead along its heading. */
  function chaseCamera(camera, state, dt) {
    const ship = state.ship;
    const back = 26;
    const height = 17;
    const wantX = ship.x - Math.cos(ship.heading) * back;
    const wantZ = ship.z - Math.sin(ship.heading) * back;
    const lookX = ship.x + Math.cos(ship.heading) * 14;
    const lookZ = ship.z + Math.sin(ship.heading) * 14;
    const k = Math.min(1, dt * 4);
    camera.position.x += (wantX - camera.position.x) * k;
    camera.position.y += (height - camera.position.y) * k;
    camera.position.z += (wantZ - camera.position.z) * k;
    camera.lookAt(lookX, 0, lookZ);
  }

  /** Title camera: a slow orbit around the whole system, the ship in view. */
  function titleCamera(camera, time) {
    const angle = time * 0.03;
    const radius = 240;
    camera.position.set(Math.cos(angle) * radius, 90, Math.sin(angle) * radius);
    camera.lookAt(0, 0, 0);
  }

  /** A closer, lower camera while landed, so the surface panel reads as a place. */
  function landedCamera(camera, state, dt) {
    const ship = state.ship;
    const planet = state.planets[ship.landed];
    const dir = Math.atan2(ship.z - planet.z, ship.x - planet.x);
    const wantX = planet.x + Math.cos(dir) * (planet.radius + 26);
    const wantZ = planet.z + Math.sin(dir) * (planet.radius + 26);
    const k = Math.min(1, dt * 3);
    camera.position.x += (wantX - camera.position.x) * k;
    camera.position.y += (13 - camera.position.y) * k;
    camera.position.z += (wantZ - camera.position.z) * k;
    camera.lookAt(planet.x, 0, planet.z);
  }

  let titleTime = 0;
  return {
    project,
    screenToGround,
    /** Paint one frame: advance the meshes, place the camera, render. */
    draw(state, screen, dt, time) {
      titleTime += dt;
      updateSystemMeshes(meshes, state, dt, titleTime);
      if (screen === SCREEN_TITLE) titleCamera(camera, titleTime);
      else if (screen === SCREEN_PLAY && state.ship.landed >= 0) landedCamera(camera, state, dt);
      else chaseCamera(camera, state, dt);
      // The storm tints the scene while it rages.
      if (state.stormActive) {
        scene.fog.color.setHex(0x2a0e04);
        scene.fog.density = 0.0028;
      } else {
        scene.fog.color.setHex(0x04060f);
        scene.fog.density = 0.0016;
      }
      renderer.render(scene, camera);
    },
    /** Rebuild the meshes after a world reset (a new game). */
    rebuild(state) {
      scene.remove(meshes.group);
      const fresh = createSystemMeshes(state);
      scene.add(fresh.group);
      meshes.group = fresh.group;
      Object.assign(meshes, fresh);
    },
  };
}
