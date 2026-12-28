#!/usr/bin/env node
/**
 * ChatAPI WeChat MCP Server (`chatapi-wechat-mcp`).
 *
 * Standalone Model Context Protocol (MCP) server over stdio that implements
 * WeChat messaging, QR login lifecycle, contacts/conversations lookup, media
 * transfer, and webhook tools directly against the ChatAPI REST API
 * (`https://chatapi.site/v1/*`).
 *
 * Zero external runtime dependencies — requires only Node.js >= 18.
 */

import readline from 'node:readline';
import { ChatApiClient, DEFAULT_API_BASE } from './client.mjs';
import { RESOURCE_DEFINITIONS, callTool, listTools, readResource } from './tools.mjs';

export const SERVER_NAME = 'chatapi-wechat-mcp';
export const SERVER_VERSION = '1.1.0';
const SUPPORTED_PROTOCOL_VERSIONS = [
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
];

const SERVER_INSTRUCTIONS =
  'ChatAPI WeChat MCP server provides WeChat messaging, QR login lifecycle, contacts & conversations lookup, media upload/download, and webhook management via the ChatAPI REST API. Always respect user privacy and confirm before sending messages to unfamiliar contacts.';

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  process.stdout.write(
    `${SERVER_NAME} v${SERVER_VERSION}\n\n` +
      `Usage: CHATAPI_API_KEY=ck_live_... chatapi-wechat-mcp\n\n` +
      `Environment variables:\n` +
      `  CHATAPI_API_KEY   ChatAPI API key created at https://chatapi.site/keys (required for tool execution)\n` +
      `  CHATAPI_API_BASE  Optional ChatAPI REST API base URL (default: ${DEFAULT_API_BASE})\n`,
  );
  process.exit(0);
}
if (args.includes('--version') || args.includes('-v')) {
  process.stdout.write(`${SERVER_VERSION}\n`);
  process.exit(0);
}

const client = new ChatApiClient({
  apiKey: process.env.CHATAPI_API_KEY || '',
  apiBase: process.env.CHATAPI_API_BASE || DEFAULT_API_BASE,
  userAgent: `${SERVER_NAME}/${SERVER_VERSION}`,
});

function writeJson(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function jsonrpcOk(id, result) {
  return { jsonrpc: '2.0', id, result };
}

function jsonrpcErr(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== 'object') {
    writeJson(jsonrpcErr(null, -32600, 'Invalid Request'));
    return;
  }

  const { id, method, params } = msg;
  const isNotification = id === undefined || id === null;

  if (typeof method !== 'string' || !method.length) {
    if (!isNotification) writeJson(jsonrpcErr(id, -32600, 'Invalid Request: missing method'));
    return;
  }

  // Notifications require no response.
  if (isNotification) {
    return;
  }

  try {
    if (method === 'initialize') {
      const requested = params?.protocolVersion;
      const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
        ? requested
        : '2025-11-25';
      writeJson(
        jsonrpcOk(id, {
          protocolVersion,
          capabilities: {
            tools: { listChanged: false },
            resources: { listChanged: false },
          },
          serverInfo: {
            name: SERVER_NAME,
            version: SERVER_VERSION,
          },
          instructions: SERVER_INSTRUCTIONS,
        }),
      );
      return;
    }

    if (method === 'ping') {
      writeJson(jsonrpcOk(id, {}));
      return;
    }

    if (method === 'tools/list') {
      writeJson(jsonrpcOk(id, { tools: listTools() }));
      return;
    }

    if (method === 'tools/call') {
      const name = params?.name;
      if (typeof name !== 'string' || !name.trim()) {
        writeJson(jsonrpcErr(id, -32602, 'Invalid params: `name` is required'));
        return;
      }
      const result = await callTool(client, name.trim(), params?.arguments ?? {});
      writeJson(jsonrpcOk(id, result));
      return;
    }

    if (method === 'resources/list') {
      writeJson(jsonrpcOk(id, { resources: RESOURCE_DEFINITIONS }));
      return;
    }

    if (method === 'resources/read') {
      const uri = params?.uri;
      if (typeof uri !== 'string' || !uri.trim()) {
        writeJson(jsonrpcErr(id, -32602, 'Invalid params: `uri` is required'));
        return;
      }
      const res = await readResource(client, uri.trim());
      writeJson(jsonrpcOk(id, res));
      return;
    }

    writeJson(jsonrpcErr(id, -32601, `Method not found: ${method}`));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    writeJson(jsonrpcErr(id, -32603, message));
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

// Process requests sequentially to preserve deterministic stdio framing.
let chain = Promise.resolve();
rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    writeJson(jsonrpcErr(null, -32700, 'Parse error: invalid JSON'));
    return;
  }
  chain = chain.then(() => handleMessage(msg));
});
