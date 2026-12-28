# ChatAPI WeChat MCP Server (`wechat-mcp`)

<p align="center">
  <a href="README.md">简体中文</a> | <strong>English</strong>
</p>

[![Website](https://img.shields.io/badge/Website-chatapi.site-10b981)](https://chatapi.site)
[![MCP](https://img.shields.io/badge/MCP-Streamable%20HTTP%20%2B%20stdio-0ea5e9)](https://chatapi.site/mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Official **Model Context Protocol (MCP)** server for **WeChat** powered by [ChatAPI](https://chatapi.site).

Connect **Claude Desktop, Cursor, Windsurf, Claude Code, ChatGPT**, or any MCP-compatible AI agent to your personal WeChat session — read and send messages, mention group members (`@mentions`), quote replies, fetch full-resolution images/files, browse contacts and group rosters, manage HMAC webhooks, and wake up agents in real time via filtered MCP Events.

> **Pay-as-you-go**: built for personal AI assistants (~$5/month for 24/7 online availability) with zero monthly seat lock-in.

---

## Features

- **Flexible Deployment Options**:
  1. **Hosted Remote MCP (OAuth 2.1 — Zero Install, Recommended)**: Point any Streamable HTTP MCP client directly to `https://chatapi.site/mcp` and authorize in your browser.
  2. **Local stdio MCP (`npx`)**: Run `npx -y github:chatapi-site/wechat-mcp` locally for desktop clients that only support stdio.
  3. **Docker**: Lightweight zero-dependency container image ready for self-hosted agent stacks.
- **40+ Production MCP Tools** covering:
  - **Session & QR Login Lifecycle**: create isolated sessions, fetch QR login images, monitor login states, and perform graceful logout/cleanup.
  - **Messaging & Rich Content**: send text, group `@mentions`, quote replies, images, and files; recall sent messages; paginate and backfill conversation history.
  - **Contacts & Group Chats**: list recent conversations (including pinned status and unread counts), contacts, and group member rosters; mark conversations as read.
  - **HD Media & Attachments**: retrieve thumbnails and on-demand full-resolution images, files, and videos.
  - **Real-Time Wake-Ups**: HMAC-SHA256 signed Webhooks + filtered MCP Events (`conversation_ids`, `keywords_any`, `only_mentions_me`, `exclude_keywords`, `cooldown_seconds`) so noisy group chats never waste agent tokens.
  - **Transparent Usage & Billing**: inspect balance, rates, and itemized ledger directly from your agent.

---

## Quick Start

### Option 1: Hosted Remote MCP (Recommended — OAuth 2.1)

For clients supporting Remote Streamable HTTP MCP + OAuth 2.1 (Claude, ChatGPT, Cursor, Claude Code, etc.):

```json
{
  "mcpServers": {
    "chatapi-wechat": {
      "url": "https://chatapi.site/mcp"
    }
  }
}
```

Authorize once in your browser — no API key copy-pasting required.

### Option 2: Local stdio MCP via `npx`

1. Sign up at [chatapi.site](https://chatapi.site) and create an API key at `https://chatapi.site/keys`.
2. Add to your MCP client config (`claude_desktop_config.json`, `.cursor/mcp.json`, etc.):

```json
{
  "mcpServers": {
    "chatapi-wechat": {
      "command": "npx",
      "args": ["-y", "github:chatapi-site/wechat-mcp"],
      "env": {
        "CHATAPI_API_KEY": "ck_live_your_api_key_here"
      }
    }
  }
}
```

### Option 3: Docker

```bash
docker build -t chatapi-wechat-mcp .
docker run -i --rm -e CHATAPI_API_KEY="ck_live_your_api_key_here" chatapi-wechat-mcp
```

---

## Environment Variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `CHATAPI_API_KEY` | Yes (stdio mode) | — | API key (`ck_live_...`) created at `https://chatapi.site/keys` |
| `CHATAPI_MCP_URL` | No | `https://chatapi.site/mcp` | Remote ChatAPI MCP endpoint URL |

---

## Local Smoke Test

```bash
npm run smoke
```

Verifies stdio JSON-RPC handshake (`initialize`, `tools/list`, `ping`) without requiring a live API key.

---

## Glama MCP Server Listing

[![chatapi-site/wechat-mcp MCP server](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp/badges/score.svg)](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp)

Explore this server on its [Glama MCP Server listing](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp), where you can:

- browse the server's tools and check its quality score
- test the server online using [MCP Inspector](https://glama.ai/mcp/inspector)

---

## Responsible Use Policy

ChatAPI is built strictly for **personal AI assistants, authorized developer automation, and legitimate productivity workflows**. Automated cold outreach, spam, bulk unsolicited messaging, or account-farm abuse is strictly prohibited.

## License

[MIT](LICENSE)
