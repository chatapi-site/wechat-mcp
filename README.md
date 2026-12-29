# ChatAPI WeChat MCP Server

**简体中文** | [English](./README.en.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](./LICENSE)
[![MCP](https://img.shields.io/badge/Protocol-MCP%202025--11--25-blue.svg)](https://modelcontextprotocol.io)
[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-brightgreen.svg)](https://nodejs.org)
[![ChatAPI WeChat MCP server](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp/badges/score.svg)](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-chatapi-site-wechat-mcp-dee39fec/badge.svg)](https://www.tensorblock.co/mcp/servers/github-chatapi-site-wechat-mcp-dee39fec)


> **一句话看懂：让你的 AI 助手（Claude、ChatGPT、Cursor 等）直接帮你看微信、回微信、整理群消息、发图片和文件。**

---

## 这是什么？（非技术说明）

平时跟 AI 聊天时，AI 看不到你的微信消息，也没办法替你发消息或传文件。

接上 **ChatAPI WeChat MCP** 后，你就可以像跟私人助理说话一样，直接用自然语言让 AI 帮你处理微信里的日常事务，例如：

- **自动总结群聊**：*“帮我看看今天哪个微信群未读消息最多，把重点整理成几条待办。”*
- **快速发消息 / @同事**：*“在项目群里 @小王，提醒他下午三点准时开会。”*
- **识别图片与文件**：*“帮我看看刚才朋友发来的那张截图写了什么，然后起草一段回复。”*
- **随手传资料**：*“把刚才生成的周报直接发到我的微信文件传输助手。”*

为了安全起见，在发消息给陌生人或撤回消息前，你可以让 AI 先给你看草稿、由你确认后再发送。

### 普通用户怎么最快上手？

- **不用装任何软件（推荐）**：在 **ChatGPT** 或 **Claude.ai** 的连接器（Connectors）设置里，直接填入地址 `https://chatapi.site/mcp`，按提示登录授权即可使用（已收录于 [Glama MCP Connectors](https://glama.ai/mcp/connectors/site.chatapi/chat-api-we-chat)）。
- **在桌面端 / 编辑器里本地运行**：如果你使用 **Claude Desktop、Cursor、Windsurf、Cline** 或自己开发 AI Agent，直接按下方步骤运行本仓库的开源 MCP 服务端即可。

---

## 目录

- [这是什么？（非技术说明）](#这是什么非技术说明)
- [核心特性](#核心特性)
- [快速开始（本地运行）](#快速开始本地运行)
- [客户端配置示例](#客户端配置示例)
- [环境变量](#环境变量)
- [内置 MCP 工具与资源](#内置-mcp-工具与资源)
- [Docker 运行](#docker-运行)
- [开发与测试](#开发与测试)
- [安全提示](#安全提示)

---

## 核心特性

本仓库是面向微信的开源 [Model Context Protocol (MCP)](https://modelcontextprotocol.io) 服务端，基于 [ChatAPI](https://chatapi.site) 公开 REST API（`/v1/*`）实现：

- **原生 MCP 工具实现**：在本地完整实现 29 个微信 MCP 工具与 2 个实时 MCP 资源，附带严格 JSON Schema 校验与 MCP 工具注解（`readOnlyHint` / `destructiveHint` / `idempotentHint` / `openWorldHint`）。
- **零外部依赖**：纯 Node.js（`>= 18`）ESM 实现，使用原生 `fetch`，无需安装庞大依赖树。
- **原图与二维码原生视图**：`start_qr_login` / `get_login_qr` / `refresh_login_qr` 与 `get_message_media` 自动以 MCP 原生 `image` 内容块返回二维码与图片，方便支持视觉的模型直接查看。
- **开箱即用的图片与文件发送**：`send_image_message` / `send_file_message` 同时支持已上传的 `media_id` 或内联 `data_base64`（自动先调用 `/v1/media` 上传再发送）。
- **完整会话与群聊能力**：支持按游标分页拉取历史消息、同步会话历史、群聊成员查询、群聊 `@提及`（含 `@所有人` `notify@all`）、引用回复、2 分钟内撤回与已读同步。
- **HMAC-SHA256 签名 Webhook 管理**：直接通过 MCP 工具创建、测试、排查和重放实时事件推送。

---

## 快速开始（本地运行）

### 1. 获取 API Key

前往 [chatapi.site/keys](https://chatapi.site/keys) 注册并生成一个 `ck_live_...` API Key。

### 2. 本地运行

```bash
git clone https://github.com/chatapi-site/wechat-mcp.git
cd wechat-mcp

CHATAPI_API_KEY="ck_live_your_key" node ./src/index.mjs
```

---

## 客户端配置示例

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

## 环境变量

| 变量名 | 是否必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `CHATAPI_API_KEY` | 执行工具时必填 | — | 在 [chatapi.site/keys](https://chatapi.site/keys) 生成的 API Key（`ck_live_...`）。未配置时仍可响应 `initialize` 与 `tools/list` 检查。 |
| `CHATAPI_API_BASE` | 否 | `https://chatapi.site` | ChatAPI REST API 根地址，可按需指向自定义网关或本地 mock 服务。 |

---

## 内置 MCP 工具与资源

### 会话与扫码登录（10 个工具）

| 工具名 | 对应 REST 接口 | 说明 |
| --- | --- | --- |
| `list_accounts` | `GET /v1/accounts` | 列出所有微信会话及在线/登录状态 |
| `get_account` | `GET /v1/accounts/{id}` | 查询单个微信会话详情与统计 |
| `create_account` | `POST /v1/accounts` | 新建独立微信会话，默认立即触发扫码登录 |
| `update_account_label` | `PATCH /v1/accounts/{id}` | 修改会话备注名称 |
| `delete_account` | `DELETE /v1/accounts/{id}` | 停止并删除微信会话 |
| `start_qr_login` | `POST /v1/accounts/{id}/login` | 启动离线会话并生成登录二维码（返回内联 PNG） |
| `get_login_qr` | `GET /v1/accounts/{id}/login/qr` | 查询当前登录状态并获取有效二维码 |
| `refresh_login_qr` | `POST /v1/accounts/{id}/login/qr/refresh` | 刷新已过期的登录二维码 |
| `logout_account` | `POST /v1/accounts/{id}/logout` | 安全退出当前在线微信会话 |
| `clean_account_cache` | `POST /v1/accounts/{id}/clean` | 清理离线会话的临时缓存与日志 |

### 通讯录、会话与消息（13 个工具）

| 工具名 | 对应 REST 接口 | 说明 |
| --- | --- | --- |
| `list_contacts` | `GET /v1/accounts/{id}/contacts` | 查询或搜索联系人与群聊（支持 `q` 与 `refresh`） |
| `list_conversations` | `GET /v1/accounts/{id}/conversations` | 获取最近会话（支持按未读 `unread_only` 与 `kind` 过滤） |
| `mark_conversation_read` | `POST /v1/accounts/{id}/conversations/{cid}/read` | 标记会话已读并清除未读角标 |
| `get_conversation_members` | `GET /v1/accounts/{id}/conversations/{cid}/members` | 获取群聊成员列表与群昵称 |
| `sync_conversation_history` | `POST /v1/accounts/{id}/conversations/{cid}/history/sync` | 同步指定会话的较早历史消息 |
| `list_messages` | `GET /v1/accounts/{id}/messages` | 分页读取历史消息（`conversation_id` / `before` / `direction`） |
| `get_message_media` | `GET /v1/accounts/{id}/messages/{mid}/media` | 下载消息原图或文件（≤ 2 MiB 图片自动附带内联视图） |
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

- `chatapi://accounts` — 当前工作区微信会话列表（JSON）
- `chatapi://webhooks` — 当前工作区 Webhook 配置列表（JSON）

---

## Docker 运行

```bash
docker build -t chatapi-wechat-mcp .
docker run -i --rm -e CHATAPI_API_KEY="ck_live_your_key" chatapi-wechat-mcp
```

---

## 开发与测试

```bash
npm test
```

内置测试套件（`src/smoke-test.mjs`）会自动启动本地 Mock REST 服务，验证离线 `initialize` / `tools/list` / `resources/list` 协议握手，以及 `list_accounts`、`get_login_qr`（内联 PNG）、`send_text_message`（`@提及` + 引用回复）、`send_image_message`（自动媒体上传）、`get_message_media` 与 `resources/read` 的端到端流程。

---

## 安全提示

- 请妥善保管 `CHATAPI_API_KEY`，切勿提交至版本控制或暴露在前端代码中。
- 涉及向外部联系人发送消息或执行撤回操作时，建议在 AI 客户端中开启人工二次确认。
- 更多公开 REST API 文档请访问 [chatapi.site/docs](https://chatapi.site/docs) 与 [OpenAPI 3.1 规范](https://chatapi.site/openapi.json)。

## 开源协议

[MIT](./LICENSE)
