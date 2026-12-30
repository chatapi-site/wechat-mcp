<div align="center">

# ChatAPI WeChat MCP

[简体中文](./README.md) | **English**

Connect **personal WeChat** to Claude, ChatGPT, Cursor, Muse, and OpenClaw.<br>
Cloud Streamable HTTP (`https://chatapi.site/mcp`) with OAuth 2.1 — works on **Windows, macOS, Linux, and mobile** without keeping a desktop WeChat window open or granting screen-recording permissions.

[Website](https://chatapi.site) · [MCP Docs](https://chatapi.site/docs/mcp) · [Solution Comparison](https://chatapi.site/blog/personal-wechat-mcp-comparison) · [Step-by-Step Guide](https://chatapi.site/blog/muse-personal-wechat-mcp-guide) · [LobeHub](https://lobehub.com/mcp/chatapi-wechat-mcp)

[![npm](https://img.shields.io/npm/v/chatapi-wechat-mcp?color=emerald)](https://www.npmjs.com/package/chatapi-wechat-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![MCP](https://img.shields.io/badge/Protocol-MCP%202025--11--25-blue.svg)](https://modelcontextprotocol.io)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen.svg)](https://nodejs.org)
[![Glama Connector](https://glama.ai/mcp/connectors/io.github.chatapi-site/wechat-mcp/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.chatapi-site/wechat-mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-chatapi-site-wechat-mcp-dee39fec/badge.svg)](https://www.tensorblock.co/mcp/servers/github-chatapi-site-wechat-mcp-dee39fec)

</div>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/workflow-dark.svg">
  <img alt="ChatAPI WeChat Remote MCP workflow across Windows, macOS, Linux, and mobile: connect Claude, ChatGPT, Cursor, Muse, WorkBuddy, or OpenClaw to https://chatapi.site/mcp via OAuth 2.1 or local npx stdio, then triage unread chats with list_conversations without marking them read, fetch real message history with list_messages, inspect original images and PDFs with get_message_media, confirm drafts with the user, and send replies, group @mentions, files, or real-time webhooks." src="docs/assets/workflow-light.svg" width="100%">
</picture>

---

## What It Does

Most local WeChat automation tools rely on macOS-only screen OCR or an unlocked Windows desktop — the moment you close your laptop or switch to mobile, your agent loses access.

**ChatAPI WeChat MCP** runs personal WeChat over standard remote MCP (`https://chatapi.site/mcp`). Point your AI client at the URL, sign in once via OAuth 2.1, and scan the QR code:

- **Triage unread chats & summarize groups**: *"Check which WeChat groups have the most unread messages today and pull out anything that needs my reply."* (Read-only — does not clear unread badges)
- **Draft replies & group `@mentions`**: *"Draft a message in the project group @Alex about the 3 PM sync, and wait for my OK before sending."*
- **Read original screenshots & send files**: *"Read the screenshot my client just sent, then send the finished PDF report to File Transfer."*
- **Real-time webhooks**: Push incoming messages immediately to Dify, OpenClaw, or your own backend instead of polling.

---

## Quick Setup

### Option 1: Let Your Agent Set It Up

<details open>
<summary><b>Paste this prompt into Claude Code, Codex, Antigravity, or OpenClaw</b></summary>

```text
Set up ChatAPI WeChat MCP (https://github.com/chatapi-site/wechat-mcp) for my current AI client:
1. Detect whether I am using Claude Code, Codex, Antigravity, or another MCP host.
2. Configure the remote Streamable HTTP endpoint https://chatapi.site/mcp (OAuth 2.1) and install the companion `wechat` workflow skill from https://raw.githubusercontent.com/chatapi-site/wechat-mcp/main/plugins/chatapi-wechat/skills/wechat/SKILL.md.
3. If my client only supports local stdio MCP servers, configure the local `chatapi-wechat-mcp` stdio server from README.en.md instead.
4. Tell me whether I need to reload this session and how to finish the one-time OAuth sign-in and QR login.
```

</details>

### Option 2: CLI One-Liners

```bash
# Claude Code: install plugin (Remote MCP + safe `wechat` workflow skill)
claude plugin install chatapi-wechat --marketplace chatapi-site/wechat-mcp

# Claude Code: Remote MCP only
claude mcp add --transport http chatapi-wechat https://chatapi.site/mcp

# Codex: Remote MCP + `wechat` skill
codex mcp add chatapi-wechat --url https://chatapi.site/mcp
mkdir -p ~/.agents/skills/wechat && curl -fsSL https://raw.githubusercontent.com/chatapi-site/wechat-mcp/main/plugins/chatapi-wechat/skills/wechat/SKILL.md -o ~/.agents/skills/wechat/SKILL.md

# Antigravity (agy): Remote MCP + `wechat` skill
agy mcp add --transport http chatapi-wechat https://chatapi.site/mcp
mkdir -p ~/.gemini/config/skills/wechat && curl -fsSL https://raw.githubusercontent.com/chatapi-site/wechat-mcp/main/plugins/chatapi-wechat/skills/wechat/SKILL.md -o ~/.gemini/config/skills/wechat/SKILL.md
```

- **Web & mobile clients** (ChatGPT, Claude.ai, Muse, WorkBuddy, Cherry Studio, Dify): paste `https://chatapi.site/mcp` into your Connectors / MCP settings and complete OAuth 2.1 sign-in.

<details>
<summary><b>Option 3: Raw <code>mcpServers</code> JSON (Remote HTTP or Local stdio / npx)</b></summary>

**Remote Streamable HTTP (Recommended — OAuth 2.1, zero local runtime)**

```json
{
  "mcpServers": {
    "chatapi-wechat": {
      "type": "http",
      "url": "https://chatapi.site/mcp"
    }
  }
}
```

**Local stdio (for stdio-only hosts; create an API key at [chatapi.site/keys](https://chatapi.site/keys))**

```json
{
  "mcpServers": {
    "chatapi-wechat": {
      "command": "npx",
      "args": ["-y", "chatapi-wechat-mcp"],
      "env": {
        "CHATAPI_API_KEY": "ck_live_your_key"
      }
    }
  }
}
```

Or run directly from source (zero runtime dependencies, Node.js >= 18):

```bash
git clone https://github.com/chatapi-site/wechat-mcp.git
cd wechat-mcp
CHATAPI_API_KEY="ck_live_your_key" node ./src/index.mjs
```

</details>

---

## Companion `wechat` Skill

This repository ships [`plugins/chatapi-wechat/skills/wechat/SKILL.md`](./plugins/chatapi-wechat/skills/wechat/SKILL.md) to keep personal WeChat actions safe:

1. **Read first, resolve exact IDs**: Calls `list_accounts`, `list_conversations`, and `list_contacts` before referencing any chat; never guesses IDs or clears unread counts unexpectedly.
2. **Confirm before sending**: Shows the exact recipient/group, `@mentions`, and message body before calling `send_text_message`, `send_image_message`, `send_file_message`, or `revoke_message`.
3. **Avoid duplicate replies**: Checks the latest messages before sending follow-ups so your agent never replies over something you already answered on your phone.

---

## Environment Variables (Local stdio Only)

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `CHATAPI_API_KEY` | Yes (for tool calls) | — | API key (`ck_live_...`) created at [chatapi.site/keys](https://chatapi.site/keys). Offline `initialize` and `tools/list` work without it. |
| `CHATAPI_API_BASE` | No | `https://chatapi.site` | Optional ChatAPI REST API base URL for custom gateways or local mocks. |

---

## Built-in Tools & Resources

The open-source stdio package implements **29 core WeChat tools** and **2 live resources** with zero external dependencies (Node.js >= 18). The hosted endpoint `https://chatapi.site/mcp` is listed on the Official MCP Registry (`io.github.chatapi-site/wechat-mcp`), [Glama](https://glama.ai/mcp/connectors/io.github.chatapi-site/wechat-mcp), and [LobeHub](https://lobehub.com/mcp/chatapi-wechat-mcp).

- **Accounts & QR Login (10)**: `list_accounts`, `get_account`, `create_account`, `update_account_label`, `delete_account`, `start_qr_login`, `get_login_qr`, `refresh_login_qr`, `logout_account`, `clean_account_cache`
- **Contacts, Conversations & Messaging (13)**: `list_contacts`, `list_conversations`, `mark_conversation_read`, `get_conversation_members`, `sync_conversation_history`, `list_messages`, `get_message_media`, `fetch_message_media`, `send_text_message`, `upload_media`, `send_image_message`, `send_file_message`, `revoke_message`
- **Webhooks (6)**: `list_webhooks`, `get_webhook`, `upsert_webhook`, `delete_webhook`, `list_webhook_deliveries`, `test_webhook`
- **Resources (2)**: `chatapi://accounts`, `chatapi://webhooks`

---

## Docker & Testing

```bash
# Docker stdio
docker build -t chatapi-wechat-mcp .
docker run -i --rm -e CHATAPI_API_KEY="ck_live_your_key" chatapi-wechat-mcp

# End-to-end mock smoke tests
npm test
```

## Security Notes

- Keep `CHATAPI_API_KEY` out of source control and browser bundles.
- Start with read-only workflows first, and keep confirmation enabled before sending messages or revoking messages in active chats.
