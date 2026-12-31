// Keeps the profile file in Upstash Redis, so accounts survive restarts. Set UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.
import fs from 'node:fs';
import path from 'node:path';

const KEY = 'shadowstrike:profiles';
const GAP = 15000;   // upload at most this often

export function cloudFromEnv(env = process.env) {
  const url = (env.UPSTASH_REDIS_REST_URL || '').trim().replace(/^"|"$/g, '').replace(/\/+$/, '');
  const token = (env.UPSTASH_REDIS_REST_TOKEN || '').trim().replace(/^"|"$/g, '');
  if (!url || !token) return null;
  async function run(cmd) {
    const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(cmd), signal: AbortSignal.timeout(10000) });
    const body = await r.json().catch(() => ({}));
    if (!r.ok || body.error) throw new Error(`Upstash ${r.status}: ${body.error || 'request failed'}`);
    return body.result;
  }
  let pending = null, timer = null, chain = Promise.resolve(), sentAt = 0;
  function send() {
    clearTimeout(timer); timer = null;
    chain = chain.then(async () => {
      if (pending === null) return;
      const data = pending; pending = null; sentAt = Date.now();
      try { await run(['SET', KEY, data]); }
      catch (e) { console.error('[cloud] save failed:', e.message); if (pending === null) pending = data; schedule(); }
    });
    return chain;
  }
  function schedule() { if (!timer) { timer = setTimeout(send, Math.max(0, sentAt + GAP - Date.now())); timer.unref?.(); } }
  return {
    /** Copy the saved data into the local file before the server reads it. Throws if Upstash can't be read. */
    async restore(file) {
      const data = await run(['GET', KEY]);
      if (data) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, data); }
      else if (fs.existsSync(file)) await run(['SET', KEY, fs.readFileSync(file, 'utf8')]);
    },
    save(data) { pending = data; schedule(); },
    drain: () => send(),
  };
}
