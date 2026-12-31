import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const entry = path.join(__dirname, 'index.mjs');

// 0. Manifest consistency & MCP Registry schema guardrails
{
  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  const srv = JSON.parse(fs.readFileSync(path.join(rootDir, 'server.json'), 'utf8'));
  assert.ok(srv.description.length <= 100, `server.json description must be <= 100 chars, got ${srv.description.length}`);
  assert.equal(srv.version, pkg.version, 'server.json version must match package.json');
  assert.equal(pkg.mcpName, srv.name, 'package.json mcpName must match server.json name');
  assert.equal(srv.packages?.[0]?.version, pkg.version, 'server.json npm package version must match package.json');
}

function runStdioSession(requests, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [entry], {
      env: { ...process.env, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const replies = [];
    let stdoutBuf = '';
    let stderrBuf = '';

    child.stdout.on('data', (chunk) => {
      stdoutBuf += chunk.toString('utf8');
      let idx;
      while ((idx = stdoutBuf.indexOf('\n')) !== -1) {
        const line = stdoutBuf.slice(0, idx).trim();
        stdoutBuf = stdoutBuf.slice(idx + 1);
        if (line) replies.push(JSON.parse(line));
      }
    });
    child.stderr.on('data', (chunk) => {
      stderrBuf += chunk.toString('utf8');
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`Server exited with code ${code}: ${stderrBuf}`));
      } else {
        resolve(replies);
      }
    });

    for (const req of requests) {
      child.stdin.write(`${JSON.stringify(req)}\n`);
    }
    child.stdin.end();
  });
}

// 1. Offline inspection test (matches Glama / MCP Inspector behavior without API key)
{
  const replies = await runStdioSession(
    [
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'smoke', version: '1.0' } },
      },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      { jsonrpc: '2.0', id: 3, method: 'resources/list', params: {} },
      { jsonrpc: '2.0', id: 4, method: 'ping' },
      { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'list_accounts', arguments: {} } },
    ],
    { CHATAPI_API_KEY: '' },
  );

  assert.equal(replies.length, 5);
  assert.equal(replies[0].result.serverInfo.name, 'chatapi-wechat-mcp');
  const tools = replies[1].result.tools;
  assert.ok(tools.length >= 25, `expected >= 25 native tools, got ${tools.length}`);
  for (const t of tools) {
    assert.ok(t.name && t.title && t.description && t.inputSchema && t.annotations, `incomplete tool spec: ${t.name}`);
  }
  assert.equal(replies[2].result.resources.length, 2);
  assert.deepEqual(replies[3].result, {});
  assert.equal(replies[4].result.isError, true);
  assert.match(replies[4].result.content[0].text, /CHATAPI_API_KEY/);
}

// 2. End-to-end REST execution test against a local mock ChatAPI /v1 server
{
  const seen = [];
  const tinyPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
    'base64',
  );

  const server = http.createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const rawBody = Buffer.concat(chunks);
    const url = new URL(req.url, 'http://127.0.0.1');
    seen.push({ method: req.method, path: url.pathname, query: url.search, auth: req.headers.authorization });

    if (req.headers.authorization !== 'Bearer ck_test_mock') {
      res.writeHead(401, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'unauthorized' } }));
      return;
    }

    if (req.method === 'GET' && url.pathname === '/v1/accounts') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ items: [{ id: 'acc_1', label: 'Personal', state: 'online', login_state: 'logged_in' }] }));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/v1/accounts/acc_1/login/qr') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ state: 'qr_ready', qr_png_base64: tinyPng.toString('base64') }));
      return;
    }
    if (req.method === 'POST' && url.pathname === '/v1/media') {
      assert.equal(rawBody.length, tinyPng.length);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ media_id: 'med_123', size: rawBody.length }));
      return;
    }
    if (req.method === 'POST' && url.pathname === '/v1/accounts/acc_1/messages') {
      const payload = JSON.parse(rawBody.toString('utf8'));
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, echo: payload }));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/v1/accounts/acc_1/contacts') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        items: [
          { id: 'wxid_sz', wxid: 'wxid_sz', display_name: 'Shenzhen Mold Factory', remark: 'Mold' },
          { id: 'wxid_yiwu', wxid: 'wxid_yiwu', display_name: 'Yiwu Packaging', remark: 'Box' },
        ],
      }));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/v1/accounts/acc_1/messages') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        items: [
          { id: 'msg_in', direction: 'inbound', text: 'Sample ready' },
          { id: 'msg_out', direction: 'outbound', text: 'Please ship DHL' },
        ],
      }));
      return;
    }
    if (req.method === 'GET' && url.pathname === '/v1/accounts/acc_1/messages/msg_1/media') {
      res.writeHead(200, { 'Content-Type': 'image/png', 'X-Observed-Variant': url.searchParams.get('variant') || '' });
      res.end(tinyPng);
      return;
    }
    if (req.method === 'GET' && url.pathname === '/v1/webhooks') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ items: [{ id: 'wh_main', url: 'https://example.com/hook', enabled: true }] }));
      return;
    }
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'not_found' }));
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const replies = await runStdioSession(
      [
        { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'list_accounts', arguments: {} } },
        { jsonrpc: '2.0', id: 11, method: 'tools/call', params: { name: 'get_login_qr', arguments: { account_id: 'acc_1' } } },
        {
          jsonrpc: '2.0',
          id: 12,
          method: 'tools/call',
          params: {
            name: 'send_text_message',
            arguments: {
              account_id: 'acc_1',
              conversation_id: 'filehelper',
              text: 'Hello from native MCP server',
              mentions: ['notify@all'],
              reply_to_message_id: 'msg_0',
            },
          },
        },
        {
          jsonrpc: '2.0',
          id: 13,
          method: 'tools/call',
          params: {
            name: 'send_image_message',
            arguments: {
              account_id: 'acc_1',
              conversation_id: 'filehelper',
              data_base64: tinyPng.toString('base64'),
              filename: 'dot.png',
            },
          },
        },
        {
          jsonrpc: '2.0',
          id: 14,
          method: 'tools/call',
          params: { name: 'get_message_media', arguments: { account_id: 'acc_1', message_id: 'msg_1', variant: 'preview' } },
        },
        { jsonrpc: '2.0', id: 15, method: 'resources/read', params: { uri: 'chatapi://webhooks' } },
        { jsonrpc: '2.0', id: 16, method: 'tools/call', params: { name: 'list_contacts', arguments: { account_id: 'acc_1', q: 'mold' } } },
        { jsonrpc: '2.0', id: 17, method: 'tools/call', params: { name: 'list_messages', arguments: { account_id: 'acc_1', direction: 'inbound' } } },
      ],
      { CHATAPI_API_KEY: 'ck_test_mock', CHATAPI_API_BASE: `http://127.0.0.1:${port}` },
    );

    assert.equal(replies.length, 8);
    assert.equal(replies[0].result.isError, false);
    assert.equal(replies[0].result.structuredContent.items[0].id, 'acc_1');

    // QR tool returns inline MCP image block and strips base64 from structured JSON
    assert.equal(replies[1].result.content.length, 2);
    assert.equal(replies[1].result.content[1].type, 'image');
    assert.equal(replies[1].result.structuredContent.has_qr_image, true);

    // send_text_message sends mentions & reply_to_message_id
    assert.deepEqual(replies[2].result.structuredContent.echo.mentions, ['notify@all']);
    assert.equal(replies[2].result.structuredContent.echo.reply_to_message_id, 'msg_0');

    // send_image_message uploads base64 to /v1/media first, then posts media_id
    assert.equal(replies[3].result.structuredContent.echo.media_id, 'med_123');
    assert.equal(replies[3].result.structuredContent.echo.content_type, 'image');

    // get_message_media embeds inline image block and maps preview -> variant=thumb
    assert.equal(replies[4].result.content[1].type, 'image');
    assert.equal(replies[4].result.structuredContent.inline_attached, true);
    const mediaReq = seen.find((s) => s.path === '/v1/accounts/acc_1/messages/msg_1/media');
    assert.equal(mediaReq?.query, '?variant=thumb');

    // resources/read returns live webhooks JSON
    assert.match(replies[5].result.contents[0].text, /wh_main/);

    // list_contacts filters by q client-side even when server returns unfiltered items
    assert.equal(replies[6].result.structuredContent.items.length, 1);
    assert.equal(replies[6].result.structuredContent.items[0].wxid, 'wxid_sz');

    // list_messages filters by direction client-side even when server returns unfiltered items
    assert.equal(replies[7].result.structuredContent.items.length, 1);
    assert.equal(replies[7].result.structuredContent.items[0].id, 'msg_in');
  } finally {
    server.close();
  }
}

// 3. Validate n8n supplier workflow example JSON & JS Code nodes against production webhook envelope
{
  const wfPath = path.join(rootDir, 'examples', 'n8n-china-supplier-wechat', 'workflow.json');
  const wf = JSON.parse(fs.readFileSync(wfPath, 'utf8'));
  const filterNode = wf.nodes.find((n) => n.name === 'Filter Inbound Supplier Message');
  const formatNode = wf.nodes.find((n) => n.name === 'Format ERP & Team Alert');
  assert.ok(filterNode?.parameters?.jsCode && formatNode?.parameters?.jsCode);

  const sampleBody = {
    type: 'event',
    event_id: 'evt_wf_1',
    account_id: 'acc_sourcing',
    kind: 'message.received',
    payload: {
      id: 'msg_wf_1',
      conversation_id: '12345@chatroom',
      conversation_name: 'Dongguan CNC Group',
      sender_name: 'Chen',
      direction: 'inbound',
      content_type: 'image',
      text: '打样完成，MOQ 300，FOB 深圳 USD 4.20',
      media_url: '/v1/accounts/acc_sourcing/messages/msg_wf_1/media',
    },
  };
  const fnFilter = new Function('$input', '$env', 'require', filterNode.parameters.jsCode);
  const filtered = fnFilter(
    { first: () => ({ json: { body: sampleBody, headers: { 'x-chatapi-event': 'message.received' } } }) },
    {},
    (m) => { if (m === 'crypto') return { createHmac: () => ({ update: () => ({ digest: () => '' }) }) }; throw new Error(m); },
  );
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].json.account_id, 'acc_sourcing');
  assert.equal(filtered[0].json.has_media, true);

  const fnFormat = new Function('$input', '$', formatNode.parameters.jsCode);
  const formatted = fnFormat(
    {
      first: () => ({
        json: {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  urgency: 'high',
                  summary: 'Sample done, MOQ 300, FOB Shenzhen USD 4.20',
                  sku: 'CNC-01',
                  moq: '300',
                  unit_price: 'USD 4.20',
                  lead_time: '7 days',
                  suggested_mandarin_reply: '收到，请发打样照片和顺丰单号。',
                }),
              },
            },
          ],
        },
      }),
    },
    () => ({ first: () => filtered[0] }),
  );
  assert.equal(formatted.length, 1);
  assert.match(formatted[0].json.slack_text, /\/v1\/accounts\/acc_sourcing\/messages\/msg_wf_1\/media/);
}

console.log('All offline + end-to-end REST MCP + n8n workflow tests passed!');
