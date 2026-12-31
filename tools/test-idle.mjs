// One seat per tab, and idle people are removed from the lobby.
import { startGame } from '../server/index.js';
const g = await startGame(0, { profileFile: null, idleMs: 1500, dm: { vote: 0 } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const join = (sid, seq) => new Promise((res) => {
  const ws = new WebSocket(`ws://127.0.0.1:${g.port}/ws`), c = { ws, got: [] };
  ws.onopen = () => ws.send(JSON.stringify({ t: 'join', mode: 'lobby', name: sid, sid, seq }));
  ws.onmessage = (e) => { const m = JSON.parse(e.data); c.got.push(m.t); if (m.t === 'welcome') res(c); };
  ws.onclose = () => res(c);
});
let fails = 0; const ok = (v, m) => { if (!v) { fails++; console.log('FAIL ' + m); } };
const lobby = g.rooms.lobby;
const a = await join('tab1', 1), b = await join('tab1', 2); await sleep(100);
ok(lobby.size === 1 && a.got.includes('replaced'), 'the same tab never appears twice');
await join('tab1', 1); await sleep(100); ok(lobby.size === 1 && !b.got.includes('replaced'), 'a stale attempt is refused');
const c = await join('tab2', 1);
for (let i = 0; i < 10; i++) { c.ws.send(JSON.stringify({ t: 'in', x: i, y: 0, z: 0, yaw: 0 })); b.ws.send(JSON.stringify({ t: 'in', x: 0, y: 0, z: 0, yaw: 0 })); await sleep(250); }
ok(b.got.includes('kicked') && !c.got.includes('kicked') && lobby.size === 1, 'only the idle player is removed');
console.log(fails ? fails + ' failed' : 'idle: OK'); g.stop(); process.exit(fails ? 1 : 0);
