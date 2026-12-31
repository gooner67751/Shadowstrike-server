// Accounts must survive a server whose disk was wiped, using a fake Upstash.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const db = new Map();
const fake = http.createServer((req, res) => {
  let b = ''; req.on('data', (c) => (b += c)); req.on('end', () => {
    const [op, k, v] = JSON.parse(b); if (op === 'SET') db.set(k, v);
    res.end(JSON.stringify({ result: op === 'SET' ? 'OK' : db.get(k) ?? null }));
  });
});
await new Promise((r) => fake.listen(4101, r));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const start = async (port, url = 'http://127.0.0.1:4101') => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ss-')), 'p.json');   // fresh, empty disk each time
  const p = spawn('node', ['server/index.js'], { env: { ...process.env, PORT: port, PROFILE_FILE: file, UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: 't' }, stdio: 'ignore' });
  p.done = new Promise((r) => p.on('exit', r)); await sleep(900); return p;
};
const post = (port, route, body) => fetch(`http://127.0.0.1:${port}/api/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const account = { username: 'Keeper', password: 'secret123' };
const a = await start(4102); const reg = await post(4102, 'register', account); a.kill('SIGTERM'); await a.done;
const b = await start(4103); const log = await post(4103, 'login', account);
const health = await (await fetch('http://127.0.0.1:4103/api/health')).json(); b.kill('SIGTERM'); await b.done;
const c = await start(4104, 'http://127.0.0.1:1'); const code = await Promise.race([c.done, sleep(3000)]); c.kill();
fake.close();
const ok = reg.ok && log.ok && health.storage === 'redis' && code !== 0 && code !== undefined;
console.log(ok ? 'cloud: OK' : `FAIL cloud register=${reg.status} login=${log.status} storage=${health.storage} exit=${code}`);
process.exit(ok ? 0 : 1);
