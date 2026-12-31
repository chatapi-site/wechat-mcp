/**
 * Native MCP tool definitions, input validation, and REST API execution handlers
 * for `chatapi-wechat-mcp`.
 *
 * Each tool maps directly to ChatAPI's documented Public REST API (`/v1/*`).
 */

import { ChatApiError } from './client.mjs';

const RO_ANNOTATIONS = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

function mutAnnotations(destructive, idempotent, openWorld) {
  return {
    readOnlyHint: false,
    destructiveHint: destructive,
    idempotentHint: idempotent,
    openWorldHint: openWorld,
  };
}

function reqStr(args, key) {
  const v = args?.[key];
  if (typeof v !== 'string' || !v.trim()) {
    throw new ChatApiError(400, `Missing required string parameter \`${key}\``);
  }
  return v.trim();
}

function optStr(args, key) {
  const v = args?.[key];
  if (typeof v !== 'string') return undefined;
  const trimmed = v.trim();
  return trimmed.length ? trimmed : undefined;
}

function optBool(args, key) {
  return typeof args?.[key] === 'boolean' ? args[key] : undefined;
}

function optInt(args, key, min, max) {
  const v = args?.[key];
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'number' || !Number.isInteger(v) || v < min || v > max) {
    throw new ChatApiError(400, `Parameter \`${key}\` must be an integer between ${min} and ${max}`);
  }
  return v;
}

function optStrArray(args, key) {
  const v = args?.[key];
  if (v === undefined || v === null) return undefined;
  if (!Array.isArray(v)) {
    throw new ChatApiError(400, `Parameter \`${key}\` must be an array of strings`);
  }
  return v
    .filter((item) => typeof item === 'string' && item.trim().length > 0)
    .map((item) => item.trim());
}

function toolOk(payload) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
    isError: false,
  };
}

/**
 * Strip bulky base64 QR payloads from text JSON and attach them as native MCP image blocks.
 */
function toolOkWithQrImage(rawPayload) {
  const payload = structuredClone(rawPayload ?? {});
  let qrB64 = null;
  if (typeof payload.qr_png_base64 === 'string' && payload.qr_png_base64.trim()) {
    qrB64 = payload.qr_png_base64.trim();
    delete payload.qr_png_base64;
    payload.has_qr_image = true;
  } else if (typeof payload.login?.qr_png_base64 === 'string' && payload.login.qr_png_base64.trim()) {
    qrB64 = payload.login.qr_png_base64.trim();
    delete payload.login.qr_png_base64;
    payload.login.has_qr_image = true;
  }

  const content = [{ type: 'text', text: JSON.stringify(payload, null, 2) }];
  if (qrB64) {
    content.push({
      type: 'image',
      data: qrB64,
      mimeType: 'image/png',
    });
  }
  return {
    content,
    structuredContent: payload,
    isError: false,
  };
}

function enc(s) {
  return encodeURIComponent(s);
}

const TOOL_SPECS = [
  // ---------------- Account Lifecycle & QR Login ----------------
  {
    name: 'list_accounts',
    title: 'List WeChat Accounts',
    description:
      'List all WeChat sessions in your ChatAPI workspace, including online state, login_state, wxid, and display_name.',
    inputSchema: {
      type: 'object',
      properties: {},
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client) => toolOk(await client.requestJson('GET', '/v1/accounts')),
  },
  {
    name: 'get_account',
    title: 'Get WeChat Account Details',
    description:
      'Get detailed status, profile metadata, message counts, and configuration for a specific WeChat account.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID (e.g. acc_...)' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      return toolOk(await client.requestJson('GET', `/v1/accounts/${enc(id)}`));
    },
  },
  {
    name: 'create_account',
    title: 'Create WeChat Account',
    description:
      'Create a new isolated WeChat session. When start_login is true (default), initiates QR code login immediately and returns an inline PNG QR image when ready.',
    inputSchema: {
      type: 'object',
      required: ['label'],
      properties: {
        label: { type: 'string', minLength: 1, maxLength: 60, description: 'Display label for this WeChat session' },
        start_login: { type: 'boolean', default: true, description: 'Immediately initiate QR login after creation' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, false, false),
    handler: async (client, args) => {
      const label = reqStr(args, 'label');
      const start_login = optBool(args, 'start_login') ?? true;
      const res = await client.requestJson('POST', '/v1/accounts', { body: { label, start_login } });
      return toolOkWithQrImage(res);
    },
  },
  {
    name: 'update_account_label',
    title: 'Rename WeChat Account',
    description: 'Update the display label of an existing WeChat session.',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'label'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        label: { type: 'string', minLength: 1, maxLength: 60, description: 'New display label' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, true, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const label = reqStr(args, 'label');
      return toolOk(await client.requestJson('PATCH', `/v1/accounts/${enc(id)}`, { body: { label } }));
    },
  },
  {
    name: 'delete_account',
    title: 'Delete WeChat Account',
    description: 'Stop and permanently delete a WeChat session from ChatAPI.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID to delete' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(true, false, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      return toolOk(await client.requestJson('DELETE', `/v1/accounts/${enc(id)}`));
    },
  },
  {
    name: 'start_qr_login',
    title: 'Start QR Login',
    description:
      'Start an offline WeChat session and initiate QR code login. Returns an inline PNG QR image when ready for scanning.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, false, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      return toolOkWithQrImage(await client.requestJson('POST', `/v1/accounts/${enc(id)}/login`));
    },
  },
  {
    name: 'get_login_qr',
    title: 'Get Login QR Status',
    description:
      'Check the current QR login state (initializing, qr_ready, qr_scanned, qr_expired, logged_in) and return the scannable QR image when qr_ready.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      return toolOkWithQrImage(await client.requestJson('GET', `/v1/accounts/${enc(id)}/login/qr`));
    },
  },
  {
    name: 'refresh_login_qr',
    title: 'Refresh Expired Login QR',
    description: 'Manually refresh an expired login QR code and return the newly generated QR image.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, false, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      return toolOkWithQrImage(await client.requestJson('POST', `/v1/accounts/${enc(id)}/login/qr/refresh`));
    },
  },
  {
    name: 'logout_account',
    title: 'Logout WeChat Account',
    description: 'Gracefully log out an active online WeChat session.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(true, true, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      return toolOk(await client.requestJson('POST', `/v1/accounts/${enc(id)}/logout`));
    },
  },
  {
    name: 'clean_account_cache',
    title: 'Clean Offline Account Cache',
    description: 'Clean temporary caches and logs of an offline/logged-out WeChat session.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, true, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      return toolOk(await client.requestJson('POST', `/v1/accounts/${enc(id)}/clean`));
    },
  },

  // ---------------- Contacts, Conversations & Messaging ----------------
  {
    name: 'list_contacts',
    title: 'Search & List Contacts',
    description:
      'List or search contacts and group chats (including filehelper). Uses fast cached lookups by default; set refresh=true to force live sync.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        q: { type: 'string', description: 'Optional search keyword matching remark, nickname, group name, or wxid' },
        refresh: { type: 'boolean', default: false, description: 'Force live contact sync from online session' },
        limit: { type: 'integer', minimum: 1, maximum: 200, default: 50, description: 'Maximum contacts to return' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const q = optStr(args, 'q');
      const limit = optInt(args, 'limit', 1, 200) ?? 50;
      const res = await client.requestJson('GET', `/v1/accounts/${enc(id)}/contacts`, {
        query: { q, refresh: optBool(args, 'refresh') },
      });
      let items = Array.isArray(res?.items) ? res.items : [];
      if (q) {
        const needle = q.toLowerCase();
        items = items.filter((c) =>
          [c?.display_name, c?.nickname, c?.remark, c?.alias, c?.wxid, c?.contact_id, c?.id]
            .some((v) => typeof v === 'string' && v.toLowerCase().includes(needle)),
        );
      }
      return toolOk({
        ...res,
        count: items.length,
        total: items.length,
        truncated: items.length > limit,
        items: items.slice(0, limit),
      });
    },
  },
  {
    name: 'list_conversations',
    title: 'List Recent Conversations',
    description:
      'List recent WeChat conversations with unread counts, pinned status, drafts, and message previews. Optionally filter by unread_only or kind.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        refresh: { type: 'boolean', default: false, description: 'Force live sync from online session' },
        unread_only: { type: 'boolean', default: false, description: 'Return only conversations with unread messages' },
        kind: {
          type: 'string',
          enum: ['direct', 'group', 'openim', 'official', 'file_helper'],
          description: 'Filter by conversation kind',
        },
        limit: { type: 'integer', minimum: 1, maximum: 200, default: 30, description: 'Maximum conversations to return' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const unreadOnly = optBool(args, 'unread_only') ?? false;
      const kind = optStr(args, 'kind');
      const limit = optInt(args, 'limit', 1, 200) ?? 30;
      const res = await client.requestJson('GET', `/v1/accounts/${enc(id)}/conversations`, {
        query: { refresh: optBool(args, 'refresh') },
      });
      let items = Array.isArray(res?.items) ? res.items : [];
      if (unreadOnly) items = items.filter((c) => (c?.unread_count ?? 0) > 0);
      if (kind) items = items.filter((c) => c?.kind === kind);
      const total = items.length;
      return toolOk({ ...res, total, truncated: total > limit, items: items.slice(0, limit) });
    },
  },
  {
    name: 'mark_conversation_read',
    title: 'Mark Conversation as Read',
    description: 'Mark a WeChat conversation as read and clear its unread badge count.',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'conversation_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        conversation_id: { type: 'string', description: 'Contact wxid, group @chatroom ID, or filehelper' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, true, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const cid = reqStr(args, 'conversation_id');
      return toolOk(await client.requestJson('POST', `/v1/accounts/${enc(id)}/conversations/${enc(cid)}/read`));
    },
  },
  {
    name: 'get_conversation_members',
    title: 'List Group Chat Members',
    description: 'List members (wxids, room nicknames, remarks, avatars) of a WeChat group chat (@chatroom).',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'conversation_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        conversation_id: { type: 'string', description: 'Group chat ID ending in @chatroom' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const cid = reqStr(args, 'conversation_id');
      return toolOk(await client.requestJson('GET', `/v1/accounts/${enc(id)}/conversations/${enc(cid)}/members`));
    },
  },
  {
    name: 'sync_conversation_history',
    title: 'Sync Conversation History',
    description: 'Backfill older message history for a specific conversation into ChatAPI.',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'conversation_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        conversation_id: { type: 'string', description: 'Target conversation ID' },
        count: { type: 'integer', minimum: 1, maximum: 200, default: 50, description: 'Number of messages to sync' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, true, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const cid = reqStr(args, 'conversation_id');
      const count = optInt(args, 'count', 1, 200) ?? 50;
      return toolOk(
        await client.requestJson('POST', `/v1/accounts/${enc(id)}/conversations/${enc(cid)}/history/sync`, {
          body: { count },
        }),
      );
    },
  },
  {
    name: 'list_messages',
    title: 'List Message History',
    description:
      'Read message history for a WeChat account, optionally filtered by conversation_id, direction, and pagination cursor before.',
    inputSchema: {
      type: 'object',
      required: ['account_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        conversation_id: { type: 'string', description: 'Filter by contact wxid, @chatroom ID, or filehelper' },
        before: { type: 'string', description: 'Pagination cursor message_id from previous next_before' },
        direction: { type: 'string', enum: ['inbound', 'outbound'], description: 'Filter by message direction' },
        limit: { type: 'integer', minimum: 1, maximum: 200, default: 50, description: 'Maximum messages to return' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const direction = optStr(args, 'direction');
      const res = await client.requestJson('GET', `/v1/accounts/${enc(id)}/messages`, {
        query: {
          conversation_id: optStr(args, 'conversation_id'),
          before: optStr(args, 'before'),
          direction,
          limit: optInt(args, 'limit', 1, 200) ?? 50,
        },
      });
      if (direction && Array.isArray(res?.items)) {
        return toolOk({ ...res, items: res.items.filter((m) => m?.direction === direction) });
      }
      return toolOk(res);
    },
  },
  {
    name: 'get_message_media',
    title: 'Get Message Media',
    description:
      'Retrieve media attached to a message (photo, sticker, video, file, voice). For images up to 2 MiB, returns an inline MCP image block so the AI model can view it directly.',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'message_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        message_id: { type: 'string', description: 'Target message ID' },
        variant: { type: 'string', enum: ['full', 'preview', 'thumb'], default: 'full', description: 'Original full media or preview/thumb' },
        include_inline_image: { type: 'boolean', default: true, description: 'Embed image bytes inline when <= 2 MiB' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const mid = reqStr(args, 'message_id');
      const variant = optStr(args, 'variant') || 'full';
      const apiVariant = variant === 'preview' ? 'thumb' : variant;
      const includeInline = optBool(args, 'include_inline_image') ?? true;
      const media = await client.downloadMessageMedia(id, mid, { variant: apiVariant });
      const meta = {
        account_id: id,
        message_id: mid,
        variant,
        content_type: media.contentType,
        size_bytes: media.sizeBytes,
        download_url: media.finalUrl,
        inline_attached: false,
      };
      const content = [{ type: 'text', text: JSON.stringify(meta, null, 2) }];
      if (includeInline && media.contentType.startsWith('image/') && media.sizeBytes <= 2 * 1024 * 1024) {
        meta.inline_attached = true;
        content[0].text = JSON.stringify(meta, null, 2);
        content.push({
          type: 'image',
          data: media.bytes.toString('base64'),
          mimeType: media.contentType,
        });
      }
      return { content, structuredContent: meta, isError: false };
    },
  },
  {
    name: 'fetch_message_media',
    title: 'Fetch Original Message Media On-Demand',
    description:
      'Trigger an on-demand download of a message full-resolution original image, file attachment, video, or voice clip when only a thumbnail is cached.',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'message_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        message_id: { type: 'string', description: 'Target message ID' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, true, false),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const mid = reqStr(args, 'message_id');
      return toolOk(await client.requestJson('POST', `/v1/accounts/${enc(id)}/messages/${enc(mid)}/media/fetch`));
    },
  },
  {
    name: 'send_text_message',
    title: 'Send Text Message',
    description:
      'Send a text message to a WeChat contact, group chat, or filehelper. Supports group @mentions (wxid list or notify@all) and quote replies via reply_to_message_id.',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'conversation_id', 'text'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        conversation_id: { type: 'string', description: 'Target contact wxid, @chatroom ID, or filehelper' },
        text: { type: 'string', minLength: 1, maxLength: 4096, description: 'Message text content' },
        mentions: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional wxids to @mention in a group chat (use notify@all for @All)',
        },
        reply_to_message_id: { type: 'string', description: 'Optional message_id in the same conversation to quote/reply to' },
        client_message_id: { type: 'string', description: 'Optional client idempotency key' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, false, true),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const body = {
        conversation_id: reqStr(args, 'conversation_id'),
        content_type: 'text',
        text: reqStr(args, 'text'),
      };
      const mentions = optStrArray(args, 'mentions');
      if (mentions?.length) body.mentions = mentions;
      const replyTo = optStr(args, 'reply_to_message_id');
      if (replyTo) body.reply_to_message_id = replyTo;
      const clientMsgId = optStr(args, 'client_message_id');
      if (clientMsgId) body.client_message_id = clientMsgId;
      return toolOk(await client.requestJson('POST', `/v1/accounts/${enc(id)}/messages`, { body }));
    },
  },
  {
    name: 'upload_media',
    title: 'Upload Image or File Media',
    description:
      'Upload a base64-encoded image or file attachment to ChatAPI and receive a media_id for send_image_message or send_file_message.',
    inputSchema: {
      type: 'object',
      required: ['data_base64'],
      properties: {
        data_base64: { type: 'string', description: 'Base64-encoded file bytes (raw base64 or data URI)' },
        filename: { type: 'string', description: 'Original filename (e.g. report.pdf or photo.png)' },
        content_type: { type: 'string', description: 'Optional MIME content type' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, false, false),
    handler: async (client, args) => {
      const res = await client.uploadMedia({
        dataBase64: reqStr(args, 'data_base64'),
        filename: optStr(args, 'filename') || 'upload.bin',
        contentType: optStr(args, 'content_type') || null,
      });
      return toolOk(res);
    },
  },
  {
    name: 'send_image_message',
    title: 'Send Image Message',
    description:
      'Send an image message to a WeChat conversation. Supply either an uploaded media_id or inline data_base64.',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'conversation_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        conversation_id: { type: 'string', description: 'Target conversation ID' },
        media_id: { type: 'string', description: 'Existing media_id returned by upload_media' },
        data_base64: { type: 'string', description: 'Alternative: inline base64 PNG/JPG/GIF/WEBP image' },
        filename: { type: 'string', description: 'Optional filename when uploading inline data_base64' },
        client_message_id: { type: 'string', description: 'Optional idempotency key' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, false, true),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const cid = reqStr(args, 'conversation_id');
      let mediaId = optStr(args, 'media_id');
      const dataBase64 = optStr(args, 'data_base64');
      if (!mediaId && !dataBase64) {
        throw new ChatApiError(400, 'Provide either `media_id` or `data_base64`');
      }
      if (!mediaId && dataBase64) {
        const up = await client.uploadMedia({
          dataBase64,
          filename: optStr(args, 'filename') || 'image.png',
        });
        mediaId = up?.media_id || up?.id;
        if (!mediaId) {
          throw new ChatApiError(502, 'Media upload succeeded without returning a media_id');
        }
      }
      const body = { conversation_id: cid, content_type: 'image', media_id: mediaId };
      const clientMsgId = optStr(args, 'client_message_id');
      if (clientMsgId) body.client_message_id = clientMsgId;
      return toolOk(await client.requestJson('POST', `/v1/accounts/${enc(id)}/messages`, { body }));
    },
  },
  {
    name: 'send_file_message',
    title: 'Send File Attachment',
    description:
      'Send a file attachment to a WeChat conversation. Supply either an uploaded media_id or inline data_base64 + filename.',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'conversation_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        conversation_id: { type: 'string', description: 'Target conversation ID' },
        media_id: { type: 'string', description: 'Existing media_id returned by upload_media' },
        data_base64: { type: 'string', description: 'Alternative: inline base64 file bytes' },
        filename: { type: 'string', description: 'File display name (e.g. summary.pdf)' },
        client_message_id: { type: 'string', description: 'Optional idempotency key' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, false, true),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const cid = reqStr(args, 'conversation_id');
      const filename = optStr(args, 'filename');
      let mediaId = optStr(args, 'media_id');
      const dataBase64 = optStr(args, 'data_base64');
      if (!mediaId && !dataBase64) {
        throw new ChatApiError(400, 'Provide either `media_id` or `data_base64`');
      }
      if (!mediaId && dataBase64) {
        const up = await client.uploadMedia({
          dataBase64,
          filename: filename || 'attachment.bin',
        });
        mediaId = up?.media_id || up?.id;
        if (!mediaId) {
          throw new ChatApiError(502, 'Media upload succeeded without returning a media_id');
        }
      }
      const body = { conversation_id: cid, content_type: 'file', media_id: mediaId };
      if (filename) body.filename = filename;
      const clientMsgId = optStr(args, 'client_message_id');
      if (clientMsgId) body.client_message_id = clientMsgId;
      return toolOk(await client.requestJson('POST', `/v1/accounts/${enc(id)}/messages`, { body }));
    },
  },
  {
    name: 'revoke_message',
    title: 'Recall Sent Message',
    description: 'Recall/revoke a recently sent outbound WeChat message (within WeChat 2-minute recall window).',
    inputSchema: {
      type: 'object',
      required: ['account_id', 'message_id'],
      properties: {
        account_id: { type: 'string', description: 'ChatAPI account ID' },
        message_id: { type: 'string', description: 'Outbound message ID to recall' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(true, true, true),
    handler: async (client, args) => {
      const id = reqStr(args, 'account_id');
      const mid = reqStr(args, 'message_id');
      return toolOk(await client.requestJson('POST', `/v1/accounts/${enc(id)}/messages/${enc(mid)}/revoke`));
    },
  },

  // ---------------- Webhooks Management ----------------
  {
    name: 'list_webhooks',
    title: 'List Configured Webhooks',
    description: 'List all configured HTTPS webhooks (signing secrets are never echoed).',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: RO_ANNOTATIONS,
    handler: async (client) => toolOk(await client.requestJson('GET', '/v1/webhooks')),
  },
  {
    name: 'get_webhook',
    title: 'Get Webhook Configuration',
    description: 'Inspect a single webhook configuration by webhook_id.',
    inputSchema: {
      type: 'object',
      required: ['webhook_id'],
      properties: {
        webhook_id: { type: 'string', description: 'Webhook identifier' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const wid = reqStr(args, 'webhook_id');
      return toolOk(await client.requestJson('GET', `/v1/webhooks/${enc(wid)}`));
    },
  },
  {
    name: 'upsert_webhook',
    title: 'Create or Update Webhook',
    description:
      'Create or update an HTTPS webhook endpoint with HMAC-SHA256 signing and optional event, account, and conversation filters.',
    inputSchema: {
      type: 'object',
      required: ['webhook_id', 'url'],
      properties: {
        webhook_id: { type: 'string', description: 'Unique webhook slug (alphanumeric, -, _, .)' },
        url: { type: 'string', format: 'uri', description: 'Public HTTPS callback URL' },
        secret: { type: 'string', description: 'HMAC-SHA256 signing secret (required when creating)' },
        kinds: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['message.received', 'message.sent', 'login.state', 'account.status'],
          },
          description: 'Event kinds to subscribe to',
        },
        account_ids: { type: 'array', items: { type: 'string' }, description: 'Optional account ID allowlist' },
        conversation_ids: { type: 'array', items: { type: 'string' }, description: 'Optional conversation ID allowlist' },
        enabled: { type: 'boolean', default: true, description: 'Enable or pause webhook delivery' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, true, true),
    handler: async (client, args) => {
      const wid = reqStr(args, 'webhook_id');
      const body = {
        url: reqStr(args, 'url'),
        enabled: optBool(args, 'enabled') ?? true,
      };
      const secret = optStr(args, 'secret');
      if (secret) body.secret = secret;
      const kinds = optStrArray(args, 'kinds');
      if (kinds) body.kinds = kinds;
      const account_ids = optStrArray(args, 'account_ids');
      const conversation_ids = optStrArray(args, 'conversation_ids');
      if (account_ids || conversation_ids) {
        body.filters = {
          ...(account_ids ? { account_ids } : {}),
          ...(conversation_ids ? { conversation_ids } : {}),
        };
      }
      return toolOk(await client.requestJson('PUT', `/v1/webhooks/${enc(wid)}`, { body }));
    },
  },
  {
    name: 'delete_webhook',
    title: 'Delete Webhook',
    description: 'Delete a configured webhook and its delivery logs.',
    inputSchema: {
      type: 'object',
      required: ['webhook_id'],
      properties: {
        webhook_id: { type: 'string', description: 'Webhook identifier' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(true, true, false),
    handler: async (client, args) => {
      const wid = reqStr(args, 'webhook_id');
      return toolOk(await client.requestJson('DELETE', `/v1/webhooks/${enc(wid)}`));
    },
  },
  {
    name: 'list_webhook_deliveries',
    title: 'List Webhook Deliveries',
    description: 'Inspect recent delivery attempts and HTTP statuses for a webhook.',
    inputSchema: {
      type: 'object',
      required: ['webhook_id'],
      properties: {
        webhook_id: { type: 'string', description: 'Webhook identifier' },
        state: { type: 'string', enum: ['pending', 'delivered', 'dead'], description: 'Filter by delivery state' },
        limit: { type: 'integer', minimum: 1, maximum: 100, default: 20, description: 'Maximum rows to return' },
      },
      additionalProperties: false,
    },
    annotations: RO_ANNOTATIONS,
    handler: async (client, args) => {
      const wid = reqStr(args, 'webhook_id');
      return toolOk(
        await client.requestJson('GET', `/v1/webhooks/${enc(wid)}/deliveries`, {
          query: {
            state: optStr(args, 'state'),
            limit: optInt(args, 'limit', 1, 100) ?? 20,
          },
        }),
      );
    },
  },
  {
    name: 'test_webhook',
    title: 'Test Webhook Connectivity',
    description: 'Send an immediate signed webhook.test event to verify endpoint reachability and HMAC validation.',
    inputSchema: {
      type: 'object',
      required: ['webhook_id'],
      properties: {
        webhook_id: { type: 'string', description: 'Webhook identifier' },
      },
      additionalProperties: false,
    },
    annotations: mutAnnotations(false, false, true),
    handler: async (client, args) => {
      const wid = reqStr(args, 'webhook_id');
      return toolOk(await client.requestJson('POST', `/v1/webhooks/${enc(wid)}/test`));
    },
  },

  // ---------------- End of Tools ----------------
];

const TOOL_MAP = new Map(TOOL_SPECS.map((t) => [t.name, t]));

export function listTools() {
  return TOOL_SPECS.map(({ handler: _handler, ...publicDef }) => publicDef);
}

export async function callTool(client, name, args = {}) {
  const spec = TOOL_MAP.get(name);
  if (!spec) {
    return {
      isError: true,
      content: [{ type: 'text', text: `Unknown tool: ${name}` }],
    };
  }
  try {
    return await spec.handler(client, args && typeof args === 'object' ? args : {});
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      isError: true,
      content: [{ type: 'text', text: message }],
    };
  }
}

export const RESOURCE_DEFINITIONS = [
  {
    uri: 'chatapi://accounts',
    name: 'WeChat Accounts',
    description: 'Live snapshot of all WeChat sessions in your ChatAPI workspace.',
    mimeType: 'application/json',
  },
  {
    uri: 'chatapi://webhooks',
    name: 'Configured Webhooks',
    description: 'Live snapshot of all configured HTTPS webhooks in your ChatAPI workspace.',
    mimeType: 'application/json',
  },
];

export async function readResource(client, uri) {
  let path;
  if (uri === 'chatapi://accounts') path = '/v1/accounts';
  else if (uri === 'chatapi://webhooks') path = '/v1/webhooks';
  else throw new ChatApiError(404, `Unknown resource URI: ${uri}`);

  const data = await client.requestJson('GET', path);
  return {
    contents: [
      {
        uri,
        mimeType: 'application/json',
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}
