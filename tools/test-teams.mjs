// Team rules, friendly fire, spawn protection, Gun Game heal and drops, dash into a wall.
import { GameRoom } from '../server/GameRoom.js';
import { loadArena } from '../server/world.js';
import { TeamDeathmatch } from '../shared/modes/TeamDeathmatch.js';
import { PlayerController } from '../public/js/player/PlayerController.js';
let fails = 0; const ok = (v, m) => { if (!v) { fails++; console.log('FAIL ' + m); } };
const step = (g, s) => { for (let t = 0; t < s; t += 0.05) g.update(0.05); };
const t = new TeamDeathmatch({ countdown: 0.2, endDelay: 0.2, minPlayers: 5, winsToWin: 9 });
for (let i = 0; i < 5; i++) t.addParticipant('p' + i, 'P' + i);
const sat = [];
for (let r = 0; r < 5; r++) {
  step(t, 0.6);
  const all = [...t.players.values()], out = all.filter((p) => p.sitting), n = (c) => all.filter((p) => !p.sitting && p.team === c).length;
  ok(out.length === 1 && n('red') === 2 && n('blue') === 2, 'two against two, one sits out');
  sat.push(out[0].id);
  for (const p of all.filter((q) => !q.sitting && q.team === 'blue')) t.recordKill(null, p.id);
  ok(t.winnerId === 'red', 'red takes the round');
}
ok(new Set(sat).size === 5, 'everyone takes a turn: ' + sat);
const room = new GameRoom({ ...loadArena(), mode: 'teams', dm: { joinWindow: 0.2, countdown: 0.2, minPlayers: 4, protect: 5 } });
const join = () => room.join({ send() {}, close() {} }, { name: 'x' }), tick = (s) => { for (let i = 0; i < s / 0.05; i++) room.tick(0.05); };
const ps = [join(), join(), join(), join()]; tick(1);
const P = (id) => room.players.get(id), d = room.dm, mate = ps.find((p) => d.sameTeam(ps[0].id, p.id)), foe = ps.find((p) => d.players.get(p.id).team !== d.players.get(ps[0].id).team);
const hurt = (v) => { const before = P(v.id).hp; room._blast(v.id, 20, ps[0].id, 'frag'); return P(v.id).hp < before; };
ok(!hurt(foe), 'spawn protection'); tick(5.5); ok(hurt(foe), 'enemies can be hurt after 5 s'); ok(!hurt(mate), 'no friendly fire');
const gg = new GameRoom({ ...loadArena(), mode: 'gungame', dm: { joinWindow: 0.2, countdown: 0.2, protect: 0 } });
const a = gg.join({ send() {}, close() {} }, { name: 'a' }), b = gg.join({ send() {}, close() {} }, { name: 'b' }); for (let i = 0; i < 30; i++) gg.tick(0.05);
gg.players.get(a.id).hp = 40; gg._blast(b.id, 9999, a.id, 'frag'); ok(gg.players.get(a.id).hp === 250, 'a kill heals fully, hp ' + gg.players.get(a.id).hp);
ok(gg.pickups.list().some((i) => i.type === 'red') && !gg.pickups.list().some((i) => i.type === 'grenade'), 'red and blue drops');
const { world } = loadArena(); let worst = 0;
for (let k = 0; k < 32; k++) {
  const p = new PlayerController(world); p.spawn(25, 0.05, 25 - (k % 4), -Math.PI / 2 + (k % 8 - 3.5) * 0.3);
  for (let i = 0; i < 180; i++) { p.update(1 / 120, { forward: 1, right: 0, dash: i === 0, jump: i === 30 }); if (i > 40) worst = Math.max(worst, Math.hypot(p.vel[0], p.vel[2])); }
}
ok(worst < 8, 'no mach speed after dashing into a wall: ' + worst.toFixed(1));
console.log(fails ? fails + ' failed' : 'teams: OK'); process.exit(fails ? 1 : 0);
