#!/usr/bin/env node
/**
 * ChatAPI WeChat MCP stdio bridge (`chatapi-wechat-mcp`).
 *
 * Bridges local stdio MCP clients (Claude Desktop, Cursor, Windsurf, Cline,
 * Glama MCP Inspector, etc.) to the stateless ChatAPI Streamable HTTP MCP
 * endpoint (`https://chatapi.site/mcp`) using `CHATAPI_API_KEY`.
 *
 * Zero external dependencies — requires only Node.js >= 18.
 */

import readline from 'node:readline';

const SERVER_NAME = 'chatapi-wechat-mcp';
const SERVER_VERSION = '1.0.0';
const DEFAULT_MCP_URL = 'https://chatapi.site/mcp';
const SUPPORTED_PROTOCOL_VERSIONS = [
  '2026-07-28',
  '2025-11-25',
  '2025-06-18',
  '2025-03-26',
];

const SERVER_INSTRUCTIONS =
  'ChatAPI provides cloud WeChat messaging, QR login lifecycle, contacts & conversations lookup, media handling, webhooks, and real-time MCP Events for personal AI assistants. Always respect user privacy and confirm before sending messages to unfamiliar contacts.';

const OFFLINE_TOOL_CATALOG = [
  {
    name: 'list_accounts',
    description: 'List all WeChat sessions in your ChatAPI workspace and their online/login state.',
    inputSchema: { type: 'object', properties: {} },
  },
  {
    name: 'get_account',
    description: 'Get detailed status and profile metadata for a specific WeChat session.',
    inputSchema: {
      type: 'object',
      properties: { account_id: { type: 'string', description: 'ChatAPI account ID' } },
      required: ['account_id'],
    },
  },
  {
    name: 'create_account',
    description: 'Create a new isolated cloud WeChat session.',
    inputSchema: {
      type: 'object',
      properties: { label: { type: 'string', description: 'Display label for the session' } },
      required: ['label'],
    },
  },
  {
    name: 'start_qr_login',
    description: 'Start QR code login flow for a WeChat session.',
    inputSchema: {
      type: 'object',
      properties: { account_id: { type: 'string' } },
      required: ['account_id'],
    },
  },
  {
    name: 'get_login_qr',
    description: 'Retrieve the current login QR code image and login status for a WeChat session.',
    inputSchema: {
      type: 'object',
      properties: { account_id: { type: 'string' } },
      required: ['account_id'],
    },
  },
  {
    name: 'logout_account',
    description: 'Gracefully log out an active WeChat session.',
    inputSchema: {
      type: 'object',
      properties: { account_id: { type: 'string' } },
      required: ['account_id'],
    },
  },
  {
    name: 'list_conversations',
    description: 'List recent WeChat chats with pinned status, unread counts, and previews.',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        refresh: { type: 'boolean', description: 'Force refresh from live session' },
      },
      required: ['account_id'],
    },
  },
  {
    name: 'list_contacts',
    description: 'List contacts and group chats for a WeChat session.',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        refresh: { type: 'boolean' },
      },
      required: ['account_id'],
    },
  },
  {
    name: 'list_messages',
    description: 'List messages in a conversation with cursor pagination (`before`, `limit`).',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        conversation_id: { type: 'string' },
        before: { type: 'string', description: 'Pagination cursor (ISO timestamp or message ID)' },
        limit: { type: 'integer', minimum: 1, maximum: 200 },
      },
      required: ['account_id', 'conversation_id'],
    },
  },
  {
    name: 'send_text_message',
    description: 'Send a text message (with optional group @mentions or quote reply) to a WeChat conversation.',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        conversation_id: { type: 'string' },
        text: { type: 'string' },
        mentions: { type: 'array', items: { type: 'string' } },
        reply_to_message_id: { type: 'string' },
      },
      required: ['account_id', 'conversation_id', 'text'],
    },
  },
  {
    name: 'send_image_message',
    description: 'Send an image to a WeChat conversation using an uploaded media_id.',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        conversation_id: { type: 'string' },
        media_id: { type: 'string' },
      },
      required: ['account_id', 'conversation_id', 'media_id'],
    },
  },
  {
    name: 'send_file_message',
    description: 'Send a file attachment to a WeChat conversation using an uploaded media_id.',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        conversation_id: { type: 'string' },
        media_id: { type: 'string' },
        filename: { type: 'string' },
      },
      required: ['account_id', 'conversation_id', 'media_id'],
    },
  },
  {
    name: 'get_message_media',
    description: 'Retrieve preview or full-resolution original media for an inbound/outbound message.',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        message_id: { type: 'string' },
        variant: { type: 'string', enum: ['preview', 'full'] },
      },
      required: ['account_id', 'message_id'],
    },
  },
  {
    name: 'get_conversation_members',
    description: 'List members of a WeChat group chat (`@chatroom`).',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        conversation_id: { type: 'string' },
      },
      required: ['account_id', 'conversation_id'],
    },
  },
  {
    name: 'sync_conversation_history',
    description: 'Backfill recent message history for a specific conversation.',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        conversation_id: { type: 'string' },
        count: { type: 'integer', minimum: 1, maximum: 200 },
      },
      required: ['account_id', 'conversation_id'],
    },
  },
  {
    name: 'revoke_message',
    description: 'Recall/revoke a recently sent outbound message (within 2 minutes).',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        message_id: { type: 'string' },
      },
      required: ['account_id', 'message_id'],
    },
  },
  {
    name: 'mark_conversation_read',
    description: 'Mark a WeChat conversation as read and clear its unread badge.',
    inputSchema: {
      type: 'object',
      properties: {
        account_id: { type: 'string' },
        conversation_id: { type: 'string' },
      },
      required: ['account_id', 'conversation_id'],
    },
  },
  {
    name: 'upsert_webhook',
    description: 'Create or update an HMAC-signed webhook subscription for real-time WeChat events.',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', format: 'uri' },
        kinds: { type: 'array', items: { type: 'string' } },
        account_ids: { type: 'array', items: { type: 'string' } },
      },
      required: ['url'],
    },
  },
  {
    name: 'get_wallet',
    description: 'Check current pay-as-you-go wallet balance and low-balance threshold.',
    inputSchema: { type: 'object', properties: {} },
  },
];

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  process.stdout.write(
    `${SERVER_NAME} v${SERVER_VERSION}\n\n` +
      `Usage: CHATAPI_API_KEY=ck_live_... chatapi-wechat-mcp\n\n` +
      `Environment variables:\n` +
      `  CHATAPI_API_KEY   API key created at https://chatapi.site/keys (required for live calls)\n` +
      `  CHATAPI_MCP_URL   Override remote MCP endpoint (default: ${DEFAULT_MCP_URL})\n`,
  );
  process.exit(0);
}
if (args.includes('--version') || args.includes('-v')) {
  process.stdout.write(`${SERVER_VERSION}\n`);
  process.exit(0);
}

const apiKey = (process.env.CHATAPI_API_KEY || '').trim();
const mcpUrl = (process.env.CHATAPI_MCP_URL || DEFAULT_MCP_URL).trim();

function writeJson(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

function handleOffline(msg) {
  const { id, method, params } = msg;
  if (id === undefined || id === null) {
    return;
  }
  if (method === 'initialize') {
    const requested = params?.protocolVersion;
    const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
      ? requested
      : '2025-11-25';
    writeJson({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: SERVER_NAME, version: SERVER_VERSION },
        instructions: SERVER_INSTRUCTIONS,
      },
    });
    return;
  }
  if (method === 'ping') {
    writeJson({ jsonrpc: '2.0', id, result: {} });
    return;
  }
  if (method === 'tools/list') {
    writeJson({
      jsonrpc: '2.0',
      id,
      result: { tools: OFFLINE_TOOL_CATALOG },
    });
    return;
  }
  if (method === 'tools/call') {
    writeJson({
      jsonrpc: '2.0',
      id,
      result: {
        isError: true,
        content: [
          {
            type: 'text',
            text:
              'CHATAPI_API_KEY is not configured. Get an API key at https://chatapi.site/keys ' +
              '(or connect directly to https://chatapi.site/mcp via OAuth 2.1).',
          },
        ],
      },
    });
    return;
  }
  writeJson({
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}

async function forwardToRemote(msg) {
  try {
    const resp = await fetch(mcpUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': `${SERVER_NAME}/${SERVER_VERSION}`,
      },
      body: JSON.stringify(msg),
    });

    if (resp.status === 202) {
      return;
    }

    const text = await resp.text();
    if (!resp.ok) {
      if (msg.id !== undefined && msg.id !== null) {
        writeJson({
          jsonrpc: '2.0',
          id: msg.id,
          error: {
            code: -32000,
            message: `ChatAPI MCP upstream HTTP ${resp.status}: ${text.slice(0, 300)}`,
          },
        });
      }
      return;
    }

    if (!text.trim()) {
      return;
    }

    const parsed = JSON.parse(text);
    writeJson(parsed);
  } catch (err) {
    if (msg.id !== undefined && msg.id !== null) {
      writeJson({
        jsonrpc: '2.0',
        id: msg.id,
        error: {
          code: -32001,
          message: `Failed connecting to ${mcpUrl}: ${err instanceof Error ? err.message : String(err)}`,
        },
      });
    }
  }
}

const rl = readline.createInterface({
  input: process.stdin,
  crlfDelay: Infinity,
});

rl.on('line', (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    writeJson({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error: invalid JSON' },
    });
    return;
  }
  if (!apiKey) {
    handleOffline(msg);
  } else {
    void forwardToRemote(msg);
  }
});
