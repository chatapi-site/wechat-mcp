# ChatAPI 微信 MCP Server (`wechat-mcp`)

<p align="center">
  <strong>简体中文</strong> | <a href="README.en.md">English</a>
</p>

[![Website](https://img.shields.io/badge/Website-chatapi.site-10b981)](https://chatapi.site)
[![MCP](https://img.shields.io/badge/MCP-Streamable%20HTTP%20%2B%20stdio-0ea5e9)](https://chatapi.site/mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

由 [ChatAPI](https://chatapi.site) 提供的官方 **微信 Model Context Protocol (MCP) Server**。

将 **Claude Desktop、Cursor、Windsurf、Claude Code、ChatGPT** 或任何兼容 MCP 的 AI Agent 直接接入你的个人微信会话——支持读取与发送消息、群聊 `@提及`、引用回复、拉取原图与文件、查询通讯录与群成员、管理 HMAC Webhook，以及基于过滤规则的实时事件唤醒。

> **按量计费（Pay-as-you-go）**：面向个人 AI 助手场景设计，24/7 在线约 **$5/月**，无按席位包月门槛，用多少付多少。

---

## 核心特性

- **多种接入方式，按需选择**：
  1. **托管远程 MCP（OAuth 2.1，零安装推荐）**：支持 Streamable HTTP 的客户端直接配置 `https://chatapi.site/mcp`，浏览器一键授权即用；
  2. **本地 stdio MCP（`npx` 一键启动）**：通过 `npx -y github:chatapi-site/wechat-mcp` 本地桥接，适配仅支持 stdio 的桌面端；
  3. **Docker 容器运行**：开箱即用的轻量级镜像，零宿主机依赖。
- **40+ 生产级 MCP 工具**，覆盖完整消息与运维闭环：
  - **会话与扫码登录**：创建隔离会话、获取登录二维码图片、实时监测登录状态、安全退出与清理；
  - **消息收发与富媒体**：发送文本、群聊 `@成员`、引用回复、图片与文件；撤回已发消息；分页读取并按需同步聊天历史；
  - **通讯录与群聊**：查看最近会话列表（含置顶状态与未读数）、联系人列表、群成员花名册，支持标记会话已读；
  - **高清原图与附件**：获取图片缩略图及按需拉取原图/文件/视频下载链接；
  - **实时事件唤醒**：支持 HMAC-SHA256 签名 Webhook 与 MCP 实时事件订阅，内置服务端过滤条件（`conversation_ids`、`keywords_any`、`only_mentions_me`、`exclude_keywords`、`cooldown_seconds`），避免无关群消息反复唤醒 Agent 浪费 Token；
  - **透明用量与账单**：可直接在 Agent 内查询余额、费率与明细流水。

---

## 快速开始

### 方式一：托管远程 MCP（推荐，OAuth 2.1 免安装）

适用于支持 Remote Streamable HTTP MCP + OAuth 2.1 的客户端（如 Claude、ChatGPT、Cursor、Claude Code 等）：

```json
{
  "mcpServers": {
    "chatapi-wechat": {
      "url": "https://chatapi.site/mcp"
    }
  }
}
```

首次连接会自动跳转浏览器完成 OAuth 授权，无需手工粘贴 API Key。

### 方式二：本地 stdio MCP（`npx` 一键运行）

1. 前往 [chatapi.site](https://chatapi.site) 注册并在 `https://chatapi.site/keys` 创建 API Key；
2. 在客户端配置文件（`claude_desktop_config.json`、`.cursor/mcp.json` 等）中加入：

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

> 可选环境变量：`CHATAPI_MCP_URL`（默认 `https://chatapi.site/mcp`）。

### 方式三：Docker 运行

```bash
docker build -t chatapi-wechat-mcp .
docker run -i --rm -e CHATAPI_API_KEY="ck_live_your_api_key_here" chatapi-wechat-mcp
```

---

## 环境变量说明

| 变量名 | 必填 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `CHATAPI_API_KEY` | 本地 stdio 必填 | — | 在 `https://chatapi.site/keys` 生成的 `ck_live_...` 密钥 |
| `CHATAPI_MCP_URL` | 否 | `https://chatapi.site/mcp` | 远程 ChatAPI MCP 服务端地址 |

---

## 本地自检

```bash
npm run smoke
```

无需填写真实 API Key 即可验证 stdio JSON-RPC 握手（`initialize` / `tools/list` / `ping`）是否正常。

---

## Glama MCP 索引

[![chatapi-site/wechat-mcp MCP server](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp/badges/score.svg)](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp)

可在 [Glama MCP Server 详情页](https://glama.ai/mcp/servers/chatapi-site/wechat-mcp) 中：

- 浏览全部可用 MCP 工具并查看质量与安全评分
- 直接使用 [Glama MCP Inspector](https://glama.ai/mcp/inspector) 在线测试本服务

---

## 负责任使用声明

ChatAPI 仅面向**个人 AI 助手、经授权的开发者自动化工作流及合规效率场景**。严禁用于垃圾群发、冷启动营销骚扰或批量养号滥用。

## 开源协议

本项目基于 [MIT License](LICENSE) 开源。
