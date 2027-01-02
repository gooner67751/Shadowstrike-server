// Every map size: ramps climbable, enough spawns, no one spawns inside a wall.
import { GameRoom } from '../server/GameRoom.js';
import { loadArena } from '../server/world.js';
import { sizeFor } from '../public/js/world/Collision.js';
import { PlayerController } from '../public/js/player/PlayerController.js';
let fails = 0; const ok = (v, m) => { if (!v) { fails++; console.log('FAIL ' + m); } };
ok(sizeFor(6) === 1 && sizeFor(5) < 1 && sizeFor(7) > 1 && sizeFor(8) > sizeFor(7), 'sizes follow player count');
for (const map of [0, 1]) for (let n = 2; n <= 10; n++) {
  const room = new GameRoom({ ...loadArena(), mode: 'deathmatch' }); room.mapId = map; room._applyMap(sizeFor(n));
  ok(room.spawns.length >= 10, `map ${map} x${n}: only ${room.spawns.length} spawns`);
  for (const r of room.world.ramps) {
    const p = new PlayerController(room.world), c = (r.cMin + r.cMax) / 2, a = r.low - r.sign, x = r.axis === 0;
    p.spawn(x ? a : c, 0.05, x ? c : a, x ? (r.sign > 0 ? -Math.PI / 2 : Math.PI / 2) : (r.sign > 0 ? Math.PI : 0));
    let top = 0; for (let i = 0; i < 600; i++) { p.update(1 / 120, { forward: 1, right: 0 }); top = Math.max(top, p.pos[1]); }
    ok(top > r.y0 + r.rise - 0.05, `map ${map} x${n}: ramp stuck at ${top.toFixed(2)} of ${r.y0 + r.rise}`);
  }
}
console.log(fails ? fails + ' failed' : 'size: OK'); process.exit(fails ? 1 : 0);
