import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entry = path.join(__dirname, 'index.mjs');

const child = spawn(process.execPath, [entry], {
  env: { ...process.env, CHATAPI_API_KEY: '' },
  stdio: ['pipe', 'pipe', 'pipe'],
});

const lines = [];
let buf = '';
child.stdout.on('data', (chunk) => {
  buf += chunk.toString('utf8');
  let idx;
  while ((idx = buf.indexOf('\n')) !== -1) {
    lines.push(JSON.parse(buf.slice(0, idx)));
    buf = buf.slice(idx + 1);
  }
});

child.stdin.write(
  JSON.stringify({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'smoke', version: '1.0' } },
  }) + '\n',
);
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) + '\n');
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'ping' }) + '\n');
child.stdin.end();

await new Promise((resolve) => child.on('close', resolve));

assert.equal(lines.length, 3, `expected 3 JSON-RPC replies, got ${lines.length}`);
assert.equal(lines[0].id, 1);
assert.equal(lines[0].result.serverInfo.name, 'chatapi-wechat-mcp');
assert.equal(lines[1].id, 2);
assert.ok(lines[1].result.tools.length >= 15, 'expected tool catalog');
assert.equal(lines[2].id, 3);
console.log(`smoke test passed (${lines[1].result.tools.length} tools listed)`);
