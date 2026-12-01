import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const entry = fileURLToPath(new URL('../server.mjs', import.meta.url));

async function start(t, env = {}, preloader) {
  const args = preloader ? ['--import', 'data:text/javascript,' + encodeURIComponent(preloader)] : [];
  const child = spawn(process.execPath, [...args, entry, '--host', '127.0.0.1', '--port', '0'], {
    env: {
      ...process.env,
      OPENAI_API_KEY: '',
      ENABLE_EXPRESSIVE_VOICE: '0',
      ENABLE_AI_CLARIFICATION: '0',
      ...env,
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  const closed = once(child, 'close');
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await closed;
  });
  const lines = createInterface({ input: child.stdout });
  const port = await Promise.race([
    once(lines, 'line', { signal: AbortSignal.timeout(4000) }).then(([line]) => line.match(/port (\d+)$/)?.[1]),
    closed.then(([code]) => { throw new Error('Server exited before readiness: ' + code); }),
  ]);
  assert.ok(Number(port) > 0);
  const origin = 'http://127.0.0.1:' + port;
  return (path, body) => fetch(origin + path, body === undefined ? undefined : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

test('serves the frontend and disables optional providers without a key', async t => {
  const request = await start(t, { ENABLE_EXPRESSIVE_VOICE: '1', ENABLE_AI_CLARIFICATION: '1' });
  assert.match(await (await request('/')).text(), /AarogyaSaathi/);
  for (const asset of ['/app.mjs', '/protocols.mjs', '/style.css']) {
    assert.equal((await request(asset)).status, 200);
  }
  assert.deepEqual(await (await request('/api/status')).json(), { voice: false, clarification: false });
  for (const endpoint of ['/api/clarify', '/api/voice']) assert.equal((await request(endpoint, {})).status, 404);
  for (const file of ['/.env', '/.env.example', '/server.mjs', '/.git/config']) {
    assert.equal((await request(file)).status, 404);
  }
});

test('optional endpoint contracts with a mock provider', async t => {
  const preloader = `
    globalThis.fetch = async (url, options) => {
      const request = JSON.parse(options.body);
      if (url.endsWith('/audio/speech') && /Hinglish/.test(request.instructions)) {
        return new Response('mock mp3');
      }
      if (url.endsWith('/responses') && request.store === false) {
        const text = request.input === 'supported subject' ? 'skin' : 'unrecognised output';
        return Response.json({ output: [{ content: [{ type: 'output_text', text }] }] });
      }
      return new Response(null, { status: 503 });
    };
  `;
  const request = await start(t, {
    OPENAI_API_KEY: 'mock-value-for-test',
    ENABLE_EXPRESSIVE_VOICE: '1',
    ENABLE_AI_CLARIFICATION: '1',
  }, preloader);
  assert.deepEqual(await (await request('/api/status')).json(), { voice: true, clarification: true });
  assert.deepEqual(await (await request('/api/clarify', { text: 'supported subject' })).json(), { label: 'skin' });
  assert.deepEqual(await (await request('/api/clarify', { text: 'unexpected answer' })).json(), { label: 'general' });
  const audio = await request('/api/voice', { text: 'Hello', tone: 'warm', mode: 'mix' });
  assert.equal(audio.headers.get('content-type'), 'audio/mpeg');
  assert.equal(await audio.text(), 'mock mp3');
  assert.equal((await request('/api/voice', { text: 'Hello', tone: 'toString', mode: 'mix' })).status, 400);
  assert.equal((await request('/api/voice', { text: 'Hello', tone: 'warm', mode: 'en' })).status, 503);
});
