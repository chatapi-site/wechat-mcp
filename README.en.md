# ChatAPI WeChat MCP Server

[简体中文](./README.md) | **English**

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![MCP](https://img.shields.io/badge/Protocol-MCP%202025--11--25-blue.svg)](https://modelcontextprotocol.io)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen.svg)](https://nodejs.org)
[![ChatAPI WeChat MCP server](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp/badges/score.svg)](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-chatapi-site-wechat-mcp-dee39fec/badge.svg)](https://www.tensorblock.co/mcp/servers/github-chatapi-site-wechat-mcp-dee39fec)


> **In one sentence: Let your AI assistant (Claude, ChatGPT, Cursor, etc.) read your WeChat chats, summarize busy group threads, send replies, and share photos or files for you.**

---

## What Is This? (In Plain English)

Normally, your AI assistant can't see your WeChat messages or help you reply.

Once you connect **ChatAPI WeChat MCP**, you can simply talk to your AI in everyday language — like talking to a personal assistant:

- **Summarize noisy groups**: *"Check which WeChat group has the most unread messages today and give me a short list of action items."*
- **Reply & @mention teammates**: *"Send a reminder in the Project group and @Alex that our meeting starts at 3 PM."*
- **Read screenshots & attachments**: *"Look at the screenshot my friend just sent on WeChat and help me draft a reply."*
- **Send files effortlessly**: *"Send this weekly report directly to my WeChat File Transfer Assistant."*

You stay in control: you can ask your AI to draft messages and confirm with you before anything is sent.

### Fastest Way to Get Started

- **Zero setup (recommended for non-developers)**: In **ChatGPT** or **Claude.ai** under *Settings → Connectors*, add `https://chatapi.site/mcp` and sign in — no code or local installation needed (listed on [Glama MCP Connectors](https://glama.ai/mcp/connectors/site.chatapi/chat-api-we-chat)).
- **Local desktop & developer setup**: If you use **Claude Desktop, Cursor, Windsurf, Cline**, or build custom AI agents, run this open-source MCP server locally using the steps below.

---

## Table of Contents

- [What Is This? (In Plain English)](#what-is-this-in-plain-english)
- [Features](#features)
- [Quick Start (Local Setup)](#quick-start-local-setup)
- [Client Configuration](#client-configuration)
- [Environment Variables](#environment-variables)
- [MCP Tools & Resources](#mcp-tools--resources)
- [Docker](#docker)
- [Development & Testing](#development--testing)
- [Security Notes](#security-notes)

---

## Features

This repository is an open-source [Model Context Protocol (MCP)](https://modelcontextprotocol.io) server for WeChat built directly on top of the [ChatAPI](https://chatapi.site) public REST API (`/v1/*`):

- **Native MCP Tool Suite**: Implements 29 WeChat MCP tools and 2 live MCP resources directly in this repository, complete with strict JSON Schema validation and standard MCP tool annotations (`readOnlyHint`, `destructiveHint`, `idempotentHint`, `openWorldHint`).
- **Zero External Dependencies**: Pure Node.js (`>= 18`) ESM using built-in `fetch` — small footprint, fast cold start, auditable source.
- **Native Visual Blocks for QR Codes & Photos**: `start_qr_login`, `get_login_qr`, `refresh_login_qr`, and `get_message_media` return native MCP `image` content blocks so vision-capable models can inspect QR codes and images directly.
- **Flexible Image & File Sending**: `send_image_message` and `send_file_message` accept either an uploaded `media_id` or inline `data_base64` (automatically uploading via `POST /v1/media` before sending).
- **Rich Messaging & Group Support**: Cursor-paginated message history, history backfill sync, group member listing, group `@mentions` (including `notify@all`), quote replies, 2-minute message recall, and read-receipt sync.
- **Webhook Lifecycle Tools**: Configure, inspect, test, and delete HMAC-SHA256 signed HTTPS webhooks straight from your MCP host.

---

## Quick Start (Local Setup)

### 1. Get an API Key

Create an API key (`ck_live_...`) at [chatapi.site/keys](https://chatapi.site/keys).

### 2. Run Locally

```bash
git clone https://github.com/chatapi-site/wechat-mcp.git
cd wechat-mcp

CHATAPI_API_KEY="ck_live_your_key" node ./src/index.mjs
```

---

## Client Configuration

### Claude Desktop (`claude_desktop_config.json`)

```json
{
  "mcpServers": {
    "wechat": {
      "command": "node",
      "args": ["/path/to/wechat-mcp/src/index.mjs"],
      "env": {
        "CHATAPI_API_KEY": "ck_live_your_key"
      }
    }
  }
}
```

### Cursor / Windsurf / Cline (`mcp.json`)

```json
{
  "mcpServers": {
    "wechat": {
      "command": "node",
      "args": ["/path/to/wechat-mcp/src/index.mjs"],
      "env": {
        "CHATAPI_API_KEY": "ck_live_your_key"
      }
    }
  }
}
```

---

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `CHATAPI_API_KEY` | For live tool calls | — | API key (`ck_live_...`) generated at [chatapi.site/keys](https://chatapi.site/keys). Without it, `initialize`, `tools/list`, and `resources/list` still work for schema inspection. |
| `CHATAPI_API_BASE` | No | `https://chatapi.site` | Base URL for the ChatAPI REST API (useful for custom gateways or local mocks). |

---

## MCP Tools & Resources

### Account Lifecycle & QR Login (10 tools)

| Tool | REST Endpoint | Description |
| --- | --- | --- |
| `list_accounts` | `GET /v1/accounts` | List all WeChat sessions and their online/login state |
| `get_account` | `GET /v1/accounts/{id}` | Get profile details and stats for a specific session |
| `create_account` | `POST /v1/accounts` | Create an isolated WeChat session and optionally start QR login |
| `update_account_label` | `PATCH /v1/accounts/{id}` | Rename a session label |
| `delete_account` | `DELETE /v1/accounts/{id}` | Stop and permanently remove a session |
| `start_qr_login` | `POST /v1/accounts/{id}/login` | Start an offline session and return an inline login QR PNG |
| `get_login_qr` | `GET /v1/accounts/{id}/login/qr` | Poll QR login status and retrieve the active QR PNG |
| `refresh_login_qr` | `POST /v1/accounts/{id}/login/qr/refresh` | Refresh an expired login QR code |
| `logout_account` | `POST /v1/accounts/{id}/logout` | Gracefully log out an active session |
| `clean_account_cache` | `POST /v1/accounts/{id}/clean` | Clean caches and temporary files for an offline session |

### Contacts, Conversations & Messaging (13 tools)

| Tool | REST Endpoint | Description |
| --- | --- | --- |
| `list_contacts` | `GET /v1/accounts/{id}/contacts` | List or search contacts and group chats (`q`, `refresh`) |
| `list_conversations` | `GET /v1/accounts/{id}/conversations` | List recent conversations with `unread_only` and `kind` filters |
| `mark_conversation_read` | `POST /v1/accounts/{id}/conversations/{cid}/read` | Mark a conversation read and clear its unread badge |
| `get_conversation_members` | `GET /v1/accounts/{id}/conversations/{cid}/members` | List members and room nicknames of a `@chatroom` group |
| `sync_conversation_history` | `POST /v1/accounts/{id}/conversations/{cid}/history/sync` | Backfill older messages for a conversation |
| `list_messages` | `GET /v1/accounts/{id}/messages` | Paginated message history (`conversation_id`, `before`, `direction`) |
| `get_message_media` | `GET /v1/accounts/{id}/messages/{mid}/media` | Fetch message image/file media (images ≤ 2 MiB attached inline) |
| `fetch_message_media` | `POST /v1/accounts/{id}/messages/{mid}/media/fetch` | Request on-demand full-resolution media download |
| `send_text_message` | `POST /v1/accounts/{id}/messages` | Send text with optional group `@mentions` and `reply_to_message_id` |
| `upload_media` | `POST /v1/media` | Upload base64 image/file bytes and get a `media_id` |
| `send_image_message` | `POST /v1/accounts/{id}/messages` | Send an image via `media_id` or auto-uploaded inline `data_base64` |
| `send_file_message` | `POST /v1/accounts/{id}/messages` | Send a file attachment via `media_id` or inline `data_base64` |
| `revoke_message` | `POST /v1/accounts/{id}/messages/{mid}/revoke` | Recall a recently sent message (within 2 minutes) |

### Webhooks Management (6 tools)

| Tool | REST Endpoint | Description |
| --- | --- | --- |
| `list_webhooks` | `GET /v1/webhooks` | List configured HTTPS webhooks |
| `get_webhook` | `GET /v1/webhooks/{id}` | Inspect a webhook configuration |
| `upsert_webhook` | `PUT /v1/webhooks/{id}` | Create or update an HMAC-SHA256 signed webhook subscription |
| `delete_webhook` | `DELETE /v1/webhooks/{id}` | Delete a webhook and its delivery logs |
| `list_webhook_deliveries` | `GET /v1/webhooks/{id}/deliveries` | Inspect delivery attempts and HTTP statuses |
| `test_webhook` | `POST /v1/webhooks/{id}/test` | Send a signed `webhook.test` probe event |

### MCP Resources

- `chatapi://accounts` — Live JSON snapshot of workspace WeChat sessions
- `chatapi://webhooks` — Live JSON snapshot of configured webhooks

---

## Docker

```bash
docker build -t chatapi-wechat-mcp .
docker run -i --rm -e CHATAPI_API_KEY="ck_live_your_key" chatapi-wechat-mcp
```

---

## Development & Testing

```bash
npm test
```

The built-in test suite (`src/smoke-test.mjs`) spins up a local mock ChatAPI `/v1` server to verify offline protocol inspection (`initialize`, `tools/list`, `resources/list`) alongside live REST execution (`list_accounts`, inline QR PNG rendering, `send_text_message` with mentions/quote reply, auto-uploaded `send_image_message`, `get_message_media`, and `resources/read`).

---

## Security Notes

- Never commit `CHATAPI_API_KEY` to source control or embed it in browser bundles.
- Require explicit human confirmation before allowing an autonomous agent to message unfamiliar contacts or recall messages.
- Full REST API documentation: [chatapi.site/docs](https://chatapi.site/docs) and [OpenAPI 3.1 Spec](https://chatapi.site/openapi.json).

## License

[MIT](./LICENSE)
