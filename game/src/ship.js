// The ship's flight model: thrust with inertia and visible drift, retro braking, and the
// gravity slingshot — the heart of the game. The ship flies in the system's plane (x/z);
// heading 0 points along +x, turning is in the plane, and the camera chases behind.

import { GRAVITY_K, GRAVITY_MAX, GRAVITY_REACH, SHIP } from './config.js';

/** Small helper: keep an angle inside (-PI, PI]. */
export function wrapAngle(angle) {
  while (angle > Math.PI) angle -= 2 * Math.PI;
  while (angle <= -Math.PI) angle += 2 * Math.PI;
  return angle;
}

/** Distance between two points in the plane. */
export function distance2D(ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  return Math.sqrt(dx * dx + dz * dz);
}

/**
 * Turn the ship toward `targetHeading` at most `rate * dt` radians, the short way round.
 * Returns the new heading.
 */
export function turnToward(heading, targetHeading, rate, dt) {
  const diff = wrapAngle(targetHeading - heading);
  const step = Math.max(-rate * dt, Math.min(rate * dt, diff));
  return wrapAngle(heading + step);
}

/**
 * Apply one physics step to the ship: thrust, braking, planetary gravity, drag and the
 * slingshot detector. `thrust` is -1..1 (forward/back), `turn` is -1..1 (left/right).
 * Mutates `ship` in place and returns an event object for the world to log.
 */
export function stepShipPhysics(ship, planets, dt, thrust, turn, finsBonus) {
  const events = { slingshot: false, slingshotPlanet: null, speedGain: 0 };
  const turnRate = SHIP.turnRate * (finsBonus ? 1.25 : 1);
  ship.heading = wrapAngle(ship.heading + turn * turnRate * dt);

  const thrustPower = SHIP.thrust * (finsBonus ? 1.25 : 1);
  if (thrust > 0 && ship.fuel > 0) {
    const burn = SHIP.fuelBurn * dt;
    ship.fuel = Math.max(0, ship.fuel - burn);
    ship.vx += Math.cos(ship.heading) * thrustPower * dt;
    ship.vz += Math.sin(ship.heading) * thrustPower * dt;
    ship.thrusting = true;
  } else if (thrust < 0) {
    // Retro burn: brakes against the current velocity, and still costs a little fuel.
    const speed = Math.hypot(ship.vx, ship.vz);
    if (speed > 0.5 && ship.fuel > 0) {
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * 0.5 * dt);
      const brake = Math.min(speed, SHIP.brake * dt);
      ship.vx -= (ship.vx / speed) * brake;
      ship.vz -= (ship.vz / speed) * brake;
    }
    ship.thrusting = false;
  } else {
    ship.thrusting = false;
  }

  // --- Gravity: every planet pulls the ship inside its gravity radius. ---
  for (let i = 0; i < planets.length; i += 1) {
    const planet = planets[i];
    const dx = planet.x - ship.x;
    const dz = planet.z - ship.z;
    const dist = Math.sqrt(dx * dx + dz * dz) || 0.001;
    const reach = planet.radius * GRAVITY_REACH;
    if (dist < reach) {
      // Pull grows as the ship closes in (inverse square), capped so retro thrust
      // can always beat it near a surface: a close pass bends the course hard,
      // a distant one only nudges it — that bend is the free slingshot.
      const strength = Math.min(GRAVITY_MAX, (GRAVITY_K * planet.radius) / (dist * dist));
      ship.vx += (dx / dist) * strength * dt;
      ship.vz += (dz / dist) * strength * dt;
    }
    // --- Slingshot: a close, fast pass bends the course and adds speed. ---
    const inside = dist < planet.radius * 2.6;
    if (inside && !planet.slingshotArmed) {
      planet.slingshotArmed = true;
    }
    if (planet.slingshotArmed && dist > reach * 0.55) {
      const speed = Math.hypot(ship.vx, ship.vz);
      if (speed > 18) {
        const gain = Math.min(16, speed * 0.12);
        ship.vx += (ship.vx / speed) * gain;
        ship.vz += (ship.vz / speed) * gain;
        events.slingshot = true;
        events.slingshotPlanet = planet;
        events.speedGain = gain;
      }
      planet.slingshotArmed = false;
    }
    if (!inside && dist > reach) planet.slingshotArmed = false;
  }

  // A whisper of drag, so a ship left alone settles instead of drifting forever.
  const drag = Math.max(0, 1 - 0.02 * dt);
  ship.vx *= drag;
  ship.vz *= drag;

  // Cap the speed so the system stays crossable and the camera stays sane.
  const speed = Math.hypot(ship.vx, ship.vz);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vz = (ship.vz / speed) * SHIP.maxSpeed;
  }

  ship.x += ship.vx * dt;
  ship.z += ship.vz * dt;
  ship.speed = Math.hypot(ship.vx, ship.vz);
  return events;
}

/** The ship's speed in world units per second. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vz);
}

/** Heading from the ship to a point, for autopilot and for the compass. */
export function headingTo(ship, x, z) {
  return Math.atan2(z - ship.z, x - ship.x);
}

/** True when the ship is slow and close enough to a planet to land on it. */
export function canLandOn(ship, planet) {
  const dist = distance2D(ship.x, ship.z, planet.x, planet.z);
  return dist < planet.radius * SHIP.landReach && ship.speed < SHIP.landSpeed;
}

/** True when the ship is slow and close enough to the beacon station to dock. */
export function canDockAt(ship, station) {
  const dist = distance2D(ship.x, ship.z, station.x, station.z);
  return dist < 14 && ship.speed < SHIP.landSpeed;
}
