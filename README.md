<div align="center">

# ChatAPI WeChat MCP

**简体中文** | [English](./README.en.md)

让 Claude、ChatGPT、Cursor、Muse、OpenClaw 等 AI 助手直接收发**个人微信**消息。<br>
云端远程直连（`https://chatapi.site/mcp`），**Windows / macOS / Linux / 手机端通用**，不用本机开微信窗口，也不用给屏幕录制权限。

[官网](https://chatapi.site) · [MCP 文档](https://chatapi.site/docs) · [海外采购 / n8n 实战](https://chatapi.site/blog/china-supplier-wechat-mcp-n8n-guide) · [方案对比](https://chatapi.site/blog/personal-wechat-mcp-comparison) · [Muse 5 步实战](https://chatapi.site/blog/muse-personal-wechat-mcp-guide) · [LobeHub 商店](https://lobehub.com/zh/mcp/chatapi-wechat-mcp)

<a href="https://cursor.com/en/install-mcp?name=chatapi-wechat&config=eyJ1cmwiOiJodHRwczovL2NoYXRhcGkuc2l0ZS9tY3AifQ%3D%3D"><img src="https://cursor.com/deeplink/mcp-install-dark.svg" alt="Add ChatAPI WeChat MCP server to Cursor" height="32" /></a>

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

## 这是什么？（大白话版）

平时跟 AI 聊天，它看不到你的微信，也没法帮你整理群消息或传文件。市面上常见的本地脚本/截屏 OCR 方案大多只支持 macOS 或必须本机常开微信、不能合盖锁屏。

**ChatAPI WeChat MCP** 直接在云端跑标准远程 MCP，你只需要在自己的 AI 助手里填一个地址、点一下网页授权并扫码登录微信，就能直接用自然语言让 AI 帮你干这些事：

- **查未读、总结群聊**：*“帮我看看今天哪些微信群未读最多，把需要我回复的列出来。”*（只读查看，不会把聊天悄悄标成已读）
- **起草回复 / 群里 @ 人**：*“在项目群里 @小王 提醒下午三点开会，先给我看草稿，确认再发。”*
- **看原图、收发文件**：*“看看刚才客户发来的那张截图写了什么，然后把生成的周报发到文件传输助手。”*
- **实时推送（Webhook）**：新消息来了毫秒级推给 n8n、Dify、OpenClaw 或你自己的服务，不用死循环轮询。
- **海外对华供应链 & n8n 自动化模板**：直接内置可一键导入的 [n8n 中国供应商微信同步模板](./examples/n8n-china-supplier-wechat/README.md)（无需中国营业执照与企微资质，自动翻译工厂群、抽 MOQ/单价/交期并写入 Slack/Notion/Odoo）。

---

## 2026 个人微信接入 AI 方案快速对比

| 维度 | **ChatAPI 云端个人微信 MCP** | **企业微信（WeCom）API** | **macOS 截屏 OCR（如 WeChat-MCP）** | **Windows 模拟点击（wxauto）** |
| --- | --- | --- | --- | --- |
| 支持个人微信好友与老群 | ✅ 完整支持 | ❌ 仅企业微信 | ✅ 仅本机登录号 | ✅ 仅本机登录号 |
| 海外公司 / 无国内营业执照可用 | ✅ 纯手机扫码即可 | ❌ 需大陆企业主体认证 | ✅ 需常开 Mac | ✅ 需常开 Windows |
| 支持系统与无头服务器 / 手机端 | ✅ Win / Mac / Linux / 手机全通用 | ✅ 全平台（仅企微） | ❌ 仅 macOS 亮屏桌面 | ❌ 仅 Windows 桌面 |
| 合盖关电脑后 24h 在线 | ✅ 云端托管不断线 | ✅ 云端 | ❌ 锁屏/休眠即断 | ❌ 锁屏/休眠即断 |
| 读未读群是否消红点 | ✅ 只读不消未读角标 | ⚠️ 仅企微内部 | ❌ 点开即标已读 | ❌ 点开即标已读 |
| 原图 / 100MB 附件 / 实时 Webhook | ✅ 原生支持 + HMAC Webhook | ⚠️ 仅企微内部且有 5 秒超时 | ❌ 无原文件下载与 Webhook | ❌ 无真实 Webhook |
| 系统录屏 / 辅助功能权限 | ✅ 零本地权限 | ✅ 无需 | ❌ 需交出系统录屏+辅助权限 | ⚠️ 依赖本机窗口焦点 |

> 完整深度对比与各客户端图解（豆包工作 / Manus Cue / ChatGPT Dots / Grok Bot / Muse）见 [chatapi.site/blog](https://chatapi.site/blog)。

---

## 1 分钟接入

### 方式一：让你的 AI 自己帮你装（推荐）

<details open>
<summary><b>复制下面这段话，直接丢给 Claude Code / Codex / Antigravity / OpenClaw</b></summary>

```text
请帮我接入 ChatAPI WeChat MCP（https://github.com/chatapi-site/wechat-mcp）：
1. 判断我当前使用的是 Claude Code、Codex、Antigravity 还是其他 MCP 客户端；
2. 优先配置云端远程端点 https://chatapi.site/mcp（Streamable HTTP + OAuth 2.1），并同步安装仓库里的 wechat 工作流技能（plugins/chatapi-wechat/skills/wechat/SKILL.md）；
3. 如果当前客户端只支持本地 stdio，再按 README 里的 npx / 本地方式配置；
4. 配完告诉我是否需要重启当前会话，以及怎么完成一次 OAuth 登录和扫码。
```

</details>

### 方式二：各客户端一行命令

```bash
# Claude Code：一键装插件（含远程 MCP + 安全操作 Skill）
claude plugin install chatapi-wechat --marketplace chatapi-site/wechat-mcp

# Claude Code：仅接入远程 MCP
claude mcp add --transport http chatapi-wechat https://chatapi.site/mcp

# Codex：接入远程 MCP + 安装 wechat Skill
codex mcp add chatapi-wechat --url https://chatapi.site/mcp
mkdir -p ~/.agents/skills/wechat && curl -fsSL https://raw.githubusercontent.com/chatapi-site/wechat-mcp/main/plugins/chatapi-wechat/skills/wechat/SKILL.md -o ~/.agents/skills/wechat/SKILL.md

# Antigravity (agy)：接入远程 MCP + 安装 wechat Skill
agy mcp add --transport http chatapi-wechat https://chatapi.site/mcp
mkdir -p ~/.gemini/config/skills/wechat && curl -fsSL https://raw.githubusercontent.com/chatapi-site/wechat-mcp/main/plugins/chatapi-wechat/skills/wechat/SKILL.md -o ~/.gemini/config/skills/wechat/SKILL.md
```

- **Cursor IDE / Cursor Cloud Agents (`cursor.com/agents`)**：点击上方 **Add to Cursor** 一键安装，或在 MCP 设置中直接填入远程端点 `https://chatapi.site/mcp`（支持 OAuth 2.1，桌面端与云端/手机端 Agent 均可用，同时支持国内微信与海外版 WeChat）。
- **网页 / 手机端零代码客户端**（Grok App / ChatGPT / Claude.ai / Muse / 腾讯 WorkBuddy / Cherry Studio / Dify）：在连接器设置里填入 `https://chatapi.site/mcp`，走一次浏览器 OAuth 2.1 登录就行。详细图文可以看 [Grok Bot 指南](https://chatapi.site/blog/grok-bot-personal-wechat-mcp-guide) 与 [Muse 5 步实战教程](https://chatapi.site/blog/muse-personal-wechat-mcp-guide)。

<details>
<summary><b>方式三：手动填 JSON（支持远程 HTTP 或本地 stdio / npx）</b></summary>

**远程 Streamable HTTP（推荐，支持 OAuth 2.1，零本地依赖）**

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

**本地 stdio（适合只支持本地进程的客户端，需在 [chatapi.site/keys](https://chatapi.site/keys) 生成 API Key）**

```json
{
  "mcpServers": {
    "chatapi-wechat": {
      "command": "npx",
      "args": ["-y", "chatapi-wechat-mcp"],
      "env": {
        "CHATAPI_API_KEY": "<YOUR_CHATAPI_API_KEY>"
      }
    }
  }
}
```

也可以直接克隆本仓库运行：

```bash
git clone https://github.com/chatapi-site/wechat-mcp.git
cd wechat-mcp
CHATAPI_API_KEY="<YOUR_CHATAPI_API_KEY>" node ./src/index.mjs
```

</details>

---

## 为什么单独做了一个 `wechat` Skill？

光有工具不够，个人微信一旦发错人就很尴尬。本仓库附带的 [`plugins/chatapi-wechat/skills/wechat/SKILL.md`](./plugins/chatapi-wechat/skills/wechat/SKILL.md) 给 AI 立了三条硬规矩：

1. **先查再动**：先调 `list_accounts` / `list_conversations` / `list_contacts` 核对真实会话和人名，不瞎猜 ID，不顺手清未读红点。
2. **外发必确认**：调 `send_text_message`、`send_image_message`、`send_file_message` 或 `revoke_message` 前，先给你看目标对象和完整正文，你点头了再发。
3. **防重复回复**：代发前先瞄一眼最新聊天记录，确认你没自己在手机上回过，避免发重。

---

## 环境变量（仅本地 stdio 模式需要）

| 变量名 | 是否必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `CHATAPI_API_KEY` | 执行工具时必填 | — | 在 [chatapi.site/keys](https://chatapi.site/keys) 生成的 API Key（`ck_live_...`）。未配置时仍可响应 `initialize` 与 `tools/list` 检查。 |
| `CHATAPI_API_BASE` | 否 | `https://chatapi.site` | ChatAPI REST API 根地址，可按需指向自定义网关或本地 mock 服务。 |

---

## 内置 MCP 工具与资源

本地开源包实现 29 个核心工具与 2 个实时资源（零外部运行依赖，纯 Node.js >= 18）；云端远程端点 `https://chatapi.site/mcp` 提供完整工作区工具集（已收录于 Official MCP Registry `io.github.chatapi-site/wechat-mcp`、[Glama](https://glama.ai/mcp/connectors/io.github.chatapi-site/wechat-mcp) 与 [LobeHub](https://lobehub.com/zh/mcp/chatapi-wechat-mcp)）。

### 会话与扫码登录（10 个工具）

| 工具名 | 对应 REST 接口 | 说明 |
| --- | --- | --- |
| `list_accounts` | `GET /v1/accounts` | 列出所有微信账号及在线/登录状态 |
| `get_account` | `GET /v1/accounts/{id}` | 查询单个微信账号详情与统计 |
| `create_account` | `POST /v1/accounts` | 新建独立微信实例，默认立即触发扫码登录 |
| `update_account_label` | `PATCH /v1/accounts/{id}` | 修改账号备注名称 |
| `delete_account` | `DELETE /v1/accounts/{id}` | 停止并删除微信实例 |
| `start_qr_login` | `POST /v1/accounts/{id}/login` | 启动离线账号并生成登录二维码（返回内联 PNG） |
| `get_login_qr` | `GET /v1/accounts/{id}/login/qr` | 查询当前登录状态并获取有效二维码 |
| `refresh_login_qr` | `POST /v1/accounts/{id}/login/qr/refresh` | 刷新已过期的登录二维码 |
| `logout_account` | `POST /v1/accounts/{id}/logout` | 安全退出当前在线微信 |
| `clean_account_cache` | `POST /v1/accounts/{id}/clean` | 清理离线账号的临时缓存与日志 |

### 通讯录、会话与消息（13 个工具）

| 工具名 | 对应 REST 接口 | 说明 |
| --- | --- | --- |
| `list_contacts` | `GET /v1/accounts/{id}/contacts` | 查询或搜索联系人与群聊（支持 `q` 与 `refresh`） |
| `list_conversations` | `GET /v1/accounts/{id}/conversations` | 获取最近会话（支持按未读 `unread_only` 与 `kind` 过滤） |
| `mark_conversation_read` | `POST /v1/accounts/{id}/conversations/{cid}/read` | 标记会话已读并清除未读角标 |
| `get_conversation_members` | `GET /v1/accounts/{id}/conversations/{cid}/members` | 获取群聊成员列表与群昵称 |
| `sync_conversation_history` | `POST /v1/accounts/{id}/conversations/{cid}/history/sync` | 同步指定会话的较早历史消息 |
| `list_messages` | `GET /v1/accounts/{id}/messages` | 分页读取历史消息（`conversation_id` / `before` / `direction`） |
| `get_message_media` | `GET /v1/accounts/{id}/messages/{mid}/media` | 下载消息原图或文件（<= 2 MiB 图片自动附带内联视图） |
| `fetch_message_media` | `POST /v1/accounts/{id}/messages/{mid}/media/fetch` | 按需补拉原图、文件、视频或语音 |
| `send_text_message` | `POST /v1/accounts/{id}/messages` | 发送文本消息（支持群 `@提及` 与 `reply_to_message_id` 引用回复） |
| `upload_media` | `POST /v1/media` | 上传 Base64 图片/文件并返回 `media_id` |
| `send_image_message` | `POST /v1/accounts/{id}/messages` | 发送图片（支持 `media_id` 或自动上传内联 `data_base64`） |
| `send_file_message` | `POST /v1/accounts/{id}/messages` | 发送文件附件（支持 `media_id` 或自动上传内联 `data_base64`） |
| `revoke_message` | `POST /v1/accounts/{id}/messages/{mid}/revoke` | 撤回 2 分钟内发出的消息 |

### Webhook 管理（6 个工具）

| 工具名 | 对应 REST 接口 | 说明 |
| --- | --- | --- |
| `list_webhooks` | `GET /v1/webhooks` | 列出已配置的 HTTPS Webhook |
| `get_webhook` | `GET /v1/webhooks/{id}` | 查看单个 Webhook 配置 |
| `upsert_webhook` | `PUT /v1/webhooks/{id}` | 创建或更新带 HMAC-SHA256 签名的 Webhook 订阅 |
| `delete_webhook` | `DELETE /v1/webhooks/{id}` | 删除 Webhook 及其投递日志 |
| `list_webhook_deliveries` | `GET /v1/webhooks/{id}/deliveries` | 查看最近投递记录与 HTTP 状态 |
| `test_webhook` | `POST /v1/webhooks/{id}/test` | 发送签名测试事件验证回调连通性 |

### MCP 资源（Resources）

- `chatapi://accounts` — 当前工作区微信账号列表（JSON）
- `chatapi://webhooks` — 当前工作区 Webhook 配置列表（JSON）

---

## Docker 运行与本地测试

```bash
# Docker stdio
docker build -t chatapi-wechat-mcp .
docker run -i --rm -e CHATAPI_API_KEY="<YOUR_CHATAPI_API_KEY>" chatapi-wechat-mcp

# 运行内置 Mock 端到端测试
npm test
```

## 安全提示

- 请妥善保管 `CHATAPI_API_KEY`，不要提交进公开代码库。
- 涉及向好友或群聊发送消息、撤回消息时，建议先用只读模式跑顺，再配合二次确认使用。
