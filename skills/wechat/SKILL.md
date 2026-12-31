---
name: wechat
description: >-
  Work with personal WeChat through the ChatAPI WeChat MCP server
  (https://chatapi.site/mcp or local stdio chatapi-wechat-mcp) on Windows,
  macOS, Linux, and cloud agents: check online WeChat accounts, triage unread
  direct messages and group chats without marking them read, search contacts
  and group members, paginate and sync chat history, view original images and
  download file attachments, draft natural replies, send confirmed texts,
  group @mentions, quote replies, images, or files, revoke messages within
  2 minutes, and manage real-time HTTPS webhooks. Use whenever the user
  mentions WeChat, Weixin, 微信, 微信群, 联系人, or 文件传输助手.
---

# Personal WeChat Workflow Skill (ChatAPI MCP)

Use this skill whenever the user asks to inspect, summarize, search, or reply to personal WeChat chats through the `chatapi-wechat` MCP server.

## 1. Read First, Resolve IDs Accurately

1. **Check active account first**: Call `list_accounts` before calling any chat tool. If multiple WeChat accounts exist and the user didn't specify which one, ask which account to use. If no account is online, offer to call `start_qr_login` / `get_login_qr` so the user can scan to log in.
2. **Resolve exact `conversation_id`**: Never guess a WeChat ID or group ID.
   - For "recent chats", "unread messages", or "what happened today": call `list_conversations(account_id, unread_only=true)` (or omit `unread_only` for recent active threads). Reading conversations and messages does **not** mark chats as read unless you explicitly call `mark_conversation_read`.
   - For a specific person or group by name/remark/alias: call `list_contacts(account_id, q=...)` and match against nickname, remark, and group name. If two contacts have similar names, stop and ask the user which one they mean.
   - For "File Transfer / 文件传输助手": locate `filehelper` via `list_conversations` or `list_contacts`.
3. **Pull enough context before summarizing**: Call `list_messages(account_id, conversation_id=..., limit=30)` and paginate backward with `before` if a thread is active. If older history hasn't been pulled yet, call `sync_conversation_history` first.
4. **Inspect attachments on demand**: When a message is an image, PDF, or document that matters to the user's request, call `get_message_media` (or `fetch_message_media` if the original file needs to be pulled first).

## 2. Strict Safety Guardrails for Outbound Actions

Sending a message on someone's personal WeChat is visible to real people immediately. Follow these rules unless the user has explicitly configured an automated rule in the same session:

- **Always confirm before sending**: Before calling `send_text_message`, `send_image_message`, `send_file_message`, or `revoke_message`, show the user:
  1. Target contact or group name (and whether anyone will be `@`mentioned),
  2. Exact message text / file name, and
  3. Whether it quotes a specific message (`reply_to_message_id`).
  Wait for clear approval before executing.
- **Avoid double replies**: Before sending a follow-up or automated reply in a chat, re-check the latest messages in `list_messages` to verify the user hasn't already replied manually from their phone.
- **Group `@`mentions**: Call `get_conversation_members` first to get the exact member ID(s) before passing mentions to `send_text_message`. Never use `notify@all` unless the user explicitly asks to `@所有人`.
- **Do not clear unread badges unexpectedly**: Only call `mark_conversation_read` when the user asks to clear unread counts.

## 3. Common High-Value Playbooks

### A. Unread Triage & Daily Group Digest (Read-Only)
1. `list_accounts` -> pick online account.
2. `list_conversations(unread_only=true)` -> prioritize direct messages and active project groups.
3. `list_messages` on each relevant thread -> group findings into:
   - **Needs your reply today** (who, what they asked, short suggested draft),
   - **Key group conclusions / decisions**,
   - **Low-priority / can skip**.
4. Offer to send any drafted reply only after the user picks which ones to send.

### B. Draft & Send Quoted Reply or File
1. Match contact/group via `list_contacts` / `list_conversations`.
2. Read the last 10–15 messages so tone and context fit naturally (avoid stiff robotic phrasing).
3. Show the draft and target to the user for confirmation.
4. Send via `send_text_message` (with `reply_to_message_id` when replying to a specific question) or `send_image_message` / `send_file_message`.

### C. Event-Driven Automation (Webhooks)
When the user wants low-latency notifications without polling, configure an HTTPS callback with `upsert_webhook`, verify reachability with `test_webhook`, and debug delivery issues via `list_webhook_deliveries`.
