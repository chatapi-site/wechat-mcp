/**
 * ChatAPI Public REST API HTTP client (`/v1/*`).
 *
 * Uses Node.js >= 18 native `fetch` with zero external runtime dependencies.
 * Authenticates via Bearer `CHATAPI_API_KEY` (`ck_live_...`).
 */

export const DEFAULT_API_BASE = 'https://chatapi.site';
const DEFAULT_TIMEOUT_MS = 30_000;

export class ChatApiError extends Error {
  constructor(status, message, detail = null) {
    super(message);
    this.name = 'ChatApiError';
    this.status = status;
    this.detail = detail;
  }
}

export function normalizeBaseUrl(raw) {
  const base = (raw || DEFAULT_API_BASE).trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(base)) {
    throw new Error(`Invalid CHATAPI_API_BASE URL: ${base}`);
  }
  return base;
}

export function decodeBase64Input(input) {
  const trimmed = String(input || '').trim();
  const dataUriMatch = /^data:([^;,]+)?;base64,([\s\S]+)$/i.exec(trimmed);
  if (dataUriMatch) {
    return {
      mimeType: dataUriMatch[1] || null,
      bytes: Buffer.from(dataUriMatch[2].replace(/\s+/g, ''), 'base64'),
    };
  }
  return {
    mimeType: null,
    bytes: Buffer.from(trimmed.replace(/\s+/g, ''), 'base64'),
  };
}

export class ChatApiClient {
  constructor({ apiKey, apiBase = DEFAULT_API_BASE, userAgent = 'chatapi-wechat-mcp/1.2.3', timeoutMs = DEFAULT_TIMEOUT_MS }) {
    this.apiKey = (apiKey || '').trim();
    this.apiBase = normalizeBaseUrl(apiBase);
    this.userAgent = userAgent;
    this.timeoutMs = timeoutMs;
  }

  ensureApiKey() {
    if (!this.apiKey) {
      throw new ChatApiError(
        401,
        'CHATAPI_API_KEY is not configured. Generate a `ck_live_...` API key at https://chatapi.site/keys and pass it via the CHATAPI_API_KEY environment variable.',
      );
    }
  }

  buildUrl(path, query = null) {
    const url = new URL(path.startsWith('/') ? path : `/${path}`, `${this.apiBase}/`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v === undefined || v === null || v === '') continue;
        url.searchParams.set(k, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
      }
    }
    return url.toString();
  }

  async requestJson(method, path, { query = null, body = undefined } = {}) {
    this.ensureApiKey();
    const url = this.buildUrl(path, query);
    const headers = {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: 'application/json',
      'User-Agent': this.userAgent,
    };
    const init = {
      method,
      headers,
      signal: AbortSignal.timeout(this.timeoutMs),
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }

    let resp;
    try {
      resp = await fetch(url, init);
    } catch (err) {
      throw new ChatApiError(
        0,
        `Network error calling ${method} ${url}: ${err instanceof Error ? err.message : String(err)}`,
      );
    }

    const text = await resp.text();
    let parsed = null;
    if (text.trim()) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = { raw: text };
      }
    }

    if (!resp.ok) {
      const errMsg =
        parsed?.error?.message ||
        parsed?.message ||
        parsed?.error ||
        text.slice(0, 300) ||
        resp.statusText;
      throw new ChatApiError(resp.status, `ChatAPI HTTP ${resp.status}: ${errMsg}`, parsed);
    }

    return parsed ?? { ok: true };
  }

  async uploadMedia({ dataBase64, filename = 'attachment.bin', contentType = null }) {
    this.ensureApiKey();
    const { mimeType, bytes } = decodeBase64Input(dataBase64);
    if (!bytes.length) {
      throw new ChatApiError(400, 'Decoded media payload is empty');
    }
    const url = this.buildUrl('/v1/media', { filename });
    const headers = {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: 'application/json',
      'Content-Type': contentType || mimeType || 'application/octet-stream',
      'User-Agent': this.userAgent,
    };

    const resp = await fetch(url, {
      method: 'POST',
      headers,
      body: bytes,
      signal: AbortSignal.timeout(Math.max(this.timeoutMs, 60_000)),
    });
    const text = await resp.text();
    let parsed = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { raw: text };
    }
    if (!resp.ok) {
      const errMsg = parsed?.error?.message || parsed?.message || text.slice(0, 300);
      throw new ChatApiError(resp.status, `Media upload failed (HTTP ${resp.status}): ${errMsg}`, parsed);
    }
    return parsed;
  }

  async downloadMessageMedia(accountId, messageId, { variant = 'full' } = {}) {
    this.ensureApiKey();
    const url = this.buildUrl(
      `/v1/accounts/${encodeURIComponent(accountId)}/messages/${encodeURIComponent(messageId)}/media`,
      { variant },
    );
    const resp = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'User-Agent': this.userAgent,
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(Math.max(this.timeoutMs, 60_000)),
    });
    if (!resp.ok) {
      const text = await resp.text();
      throw new ChatApiError(resp.status, `Media download failed (HTTP ${resp.status}): ${text.slice(0, 300)}`);
    }
    const contentType = (resp.headers.get('content-type') || 'application/octet-stream').split(';')[0].trim();
    const buf = Buffer.from(await resp.arrayBuffer());
    return {
      url,
      finalUrl: resp.url,
      contentType,
      sizeBytes: buf.length,
      bytes: buf,
    };
  }
}
