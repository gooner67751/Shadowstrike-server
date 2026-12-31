// Loads the exported arena geometry (shared/arenaWorld.json) into a CollisionWorld for the server.
import fs from 'node:fs';
import { CollisionWorld } from '../public/js/world/Collision.js';

export function loadArena(id = 0) {
  const data = JSON.parse(fs.readFileSync(new URL('../shared/arenaWorld.json', import.meta.url), 'utf8'));
  const maps = [data, ...(data.others || [])], map = maps[id % maps.length];
  const world = new CollisionWorld();
  world.boxes = map.boxes;
  world.ramps = map.ramps;
  world.bounds = { half: data.half, ceil: 28 };
  return { world, spawns: map.dmSpawns, half: data.half, maps };
}
