// Map vote: waiting -> vote (still roaming) -> majority wins, ties are random.
import { GameRoom } from '../server/GameRoom.js';
import { loadArena } from '../server/world.js';
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL ' + m); } };
for (const mode of ['deathmatch', 'gungame']) for (const [votes, expect] of [[[1, 1, 0], 1], [[0, 0, 1], 0], [[0, 1], null]]) {
  const seen = new Set();
  for (const roll of [0.01, 0.99]) {
    const room = new GameRoom({ ...loadArena(), mode, rng: () => roll, dm: { joinWindow: 0.2, vote: 0.5, minPlayers: votes.length } });
    const inbox = [], players = votes.map((_, i) => room.join({ send: (s) => inbox.push(JSON.parse(s)), close() {} }, { name: 'P' + i }));
    const tick = (s) => { for (let t = 0; t < s; t += 0.05) room.tick(0.05); };
    tick(0.3); ok(room.dm.voting != null && room.dm.phase === 'waiting', mode + ' vote opens after the join window, still roaming');
    players.forEach((p, i) => room.message(p.id, { t: 'vote', map: votes[i] }));
    tick(0.6); ok(room.dm.phase !== 'waiting' && inbox.some((m) => m.t === 'map'), mode + ' match starts after the vote');
    seen.add(room.mapId);
  }
  ok(expect === null ? seen.size === 2 : seen.size === 1 && seen.has(expect), `${mode} votes ${votes} -> ${[...seen]}`);
}
for (const mode of ['deathmatch', 'gungame']) {   // leave mid-match and come straight back: a fresh start with a vote
  const room = new GameRoom({ ...loadArena(), mode, dm: { joinWindow: 0.2, vote: 0.3, countdown: 0.2 } });
  const join = () => room.join({ send() {}, close() {} }, { name: 'x' }), tick = (s) => { for (let t = 0; t < s; t += 0.05) room.tick(0.05); };
  const a = join(), b = join(); tick(1.5); ok(room.dm.phase === 'live', mode + ' live');
  room.leave(a.id); tick(0.1); room.leave(b.id); join(); join(); tick(0.35);
  ok(room.dm.phase === 'waiting' && room.dm.voting != null, mode + ' rejoin gets a new vote, got ' + room.dm.phase);
}
console.log(fails ? fails + ' failed' : 'vote: OK'); process.exit(fails ? 1 : 0);
