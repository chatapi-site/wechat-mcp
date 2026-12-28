# ChatAPI WeChat MCP Server

[![Website](https://img.shields.io/badge/Website-chatapi.site-10b981)](https://chatapi.site)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Official **Model Context Protocol (MCP)** server for **WeChat** powered by [ChatAPI](https://chatapi.site).

Connect Claude Desktop, Cursor, Windsurf, Claude Code, or any MCP-compatible AI agent to your personal WeChat session — read and send messages, inspect group chats and contacts, fetch original images/files, manage HMAC webhooks, and wake up agents in real time via filtered MCP Events.

> **Pay-as-you-go**: designed for personal AI assistants (~$5/month for 24/7 online availability) with zero monthly seat lock-in.

---

## Features

- **Two Ways to Connect**:
  1. **Hosted Remote MCP (OAuth 2.1 — Zero Install)**: Point any Streamable HTTP MCP client directly to `https://chatapi.site/mcp`.
  2. **Local stdio MCP (`npx` / Docker)**: Run `chatapi-wechat-mcp` locally with your `CHATAPI_API_KEY`.
- **40 Production MCP Tools** covering:
  - **Session & QR Login Lifecycle**: create isolated sessions, fetch QR code images, monitor status, graceful logout.
  - **Messaging & Rich Content**: send text, group `@mentions`, quote replies, images, and files; recall sent messages; paginate & backfill chat history.
  - **Contacts & Group Chats**: list recent conversations (with pinned status & unread counts), contacts, and group member rosters; mark conversations read.
  - **HD Media & Attachments**: retrieve previews and full-resolution images/files/videos.
  - **Real-Time Wake-Ups**: HMAC-signed Webhooks + SEP-3415 MCP Events with server-side filters (`conversation_ids`, `keywords_any`, `only_mentions_me`, `exclude_keywords`, `cooldown_seconds`).
  - **Transparent Usage & Billing**: inspect balance, rates, and itemized ledger directly from your agent.

---

## Quick Start

### Option 1: Hosted Remote MCP (Recommended — OAuth 2.1)

For clients supporting Remote Streamable HTTP MCP + OAuth 2.1 (e.g., Claude, ChatGPT, Cursor, Claude Code):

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
      "args": ["-y", "chatapi-wechat-mcp"],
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

## Glama MCP Server Listing

<!-- Replace <SERVER_ID> after registering on https://glama.ai/mcp/servers -->
Explore this server on [Glama MCP Servers](https://glama.ai/mcp/servers), where you can:

- browse all available MCP tools and check its quality score
- test the server online using [Glama MCP Inspector](https://glama.ai/mcp/inspector)

---

## Responsible Use Policy

ChatAPI is built strictly for **personal AI assistants, authorized developer automation, and legitimate productivity workflows**. Automated cold outreach, spam, bulk unsolicited messaging, or account-farm abuse is strictly prohibited.

## License

[MIT](LICENSE)
