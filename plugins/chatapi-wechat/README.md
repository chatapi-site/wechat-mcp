# ChatAPI WeChat MCP Plugin

Bundles the hosted **ChatAPI WeChat Remote MCP** (`https://chatapi.site/mcp`, Streamable HTTP + OAuth 2.1) with the `wechat` workflow skill (`skills/wechat/SKILL.md`).

Unlike desktop-only screen/OCR plugins, this plugin works identically on **Windows, macOS, Linux, and cloud/mobile agents** — no local WeChat window or screen-recording permission required.

## Install

- **Claude Code**:
  ```bash
  claude plugin install chatapi-wechat --marketplace chatapi-site/wechat-mcp
  ```
- **Antigravity (`agy`)**:
  ```bash
  agy plugin install ./plugins/chatapi-wechat
  ```
- **Codex / Claude Code (MCP only)**:
  ```bash
  claude mcp add --transport http chatapi-wechat https://chatapi.site/mcp
  ```
- **Local stdio fallback (`npx`)**:
  ```bash
  CHATAPI_API_KEY="ck_live_..." npx -y chatapi-wechat-mcp
  ```

On first connection to `https://chatapi.site/mcp`, complete the browser OAuth 2.1 sign-in once, then scan the WeChat QR code in the dashboard or via `start_qr_login`.
