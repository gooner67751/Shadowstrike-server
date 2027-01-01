// Random joining, leaving, voting and shooting: the room must never crash or get stuck.
import { GameRoom } from '../server/GameRoom.js';
import { loadArena } from '../server/world.js';
const problems = new Map(); let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const note = (k) => problems.set(k, (problems.get(k) || 0) + 1);
for (let run = 0; run < 60; run++) {
  const mode = run % 2 ? 'gungame' : 'deathmatch';
  const room = new GameRoom({ ...loadArena(), mode, rng: rnd, dm: { joinWindow: 0.5, vote: 0.5, countdown: 0.3, roundTime: 3, endDelay: 0.5 } });
  const here = [];
  try {
    for (let i = 0; i < 1500; i++) {
      const r = rnd();
      if (r < 0.02 && here.length < 8) { const p = room.join({ send() {}, close() {} }, { name: 'P' + i }); if (p) here.push(p); }
      else if (r < 0.03 && here.length) room.leave(here.splice(Math.floor(rnd() * here.length), 1)[0].id);
      else if (r < 0.06 && here.length) room.message(here[Math.floor(rnd() * here.length)].id, { t: 'vote', map: rnd() < 0.5 ? 0 : 1 });
      room.tick(0.05);
      const d = room.dm;
      if (d.voting != null && d.phase !== 'waiting') note('vote open outside waiting');
      if (d.voting != null && here.length < 2) note('vote open with under 2 players');
      if (here.length === 0 && d.phase !== 'waiting' && i % 100 === 99) note('empty room stuck in ' + d.phase);
    }
    for (const p of [...here]) room.leave(p.id);
    for (let i = 0; i < 400; i++) room.tick(0.05);
    if (room.dm.phase !== 'waiting' || room.dm.voting != null || room.dm.total !== 0) note(`after everyone left: ${room.dm.phase} total=${room.dm.total}`);
    const a = room.join({ send() {}, close() {} }, { name: 'A' }), b = room.join({ send() {}, close() {} }, { name: 'B' });
    for (let i = 0; i < 100; i++) room.tick(0.05);
    if (!a || !b || room.dm.phase === 'waiting') note('a reused room never starts');
  } catch (e) { note('crash: ' + e.message + ' ' + e.stack.split('\n')[1].trim()); }
}
console.log(problems.size ? 'FAIL ' + JSON.stringify([...problems]) : 'churn: OK'); process.exit(problems.size ? 1 : 0);
