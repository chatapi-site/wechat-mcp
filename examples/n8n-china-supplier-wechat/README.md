# n8n Template: Personal WeChat Supplier Sync (No WeCom Required)

Import [`workflow.json`](./workflow.json) directly into self-hosted or cloud **n8n** to turn overnight Chinese factory & supplier messages on **personal WeChat** into translated, structured updates inside **Slack, Notion, Airtable, Google Sheets, HubSpot, or Odoo** — without a Mainland China business license or WeCom enterprise verification.

> Full bilingual guide: [How to Connect Personal WeChat to Claude, Cursor & n8n for Managing Chinese Suppliers](https://chatapi.site/blog/china-supplier-wechat-mcp-n8n-guide)

## What This Workflow Does

1. **Receives personal WeChat events in real time**: `ChatAPI WeChat Webhook` listens for `message.received` payloads pushed over HTTPS (no 5-second Official Account timeout, no desktop screen-scraping).
2. **Filters inbound supplier messages**: Skips your own outbound messages and extracts group/chat name, sender, content, and media flags.
3. **Translates factory shorthand & extracts commercial fields**: Converts Chinese sourcing jargon (`打样` sampling, `开模` tooling/mold, `交期` lead time, `含税出厂价` EXW tax-included, `水单` wire slip) into structured JSON (`urgency`, `sku`, `moq`, `unit_price`, `lead_time`, `tracking_number`, `suggested_mandarin_reply`).
4. **Alerts your team (Read-Only by Default)**: Posts a clean card to Slack (or swap the final node with native n8n **Notion**, **Odoo**, **HubSpot**, **Airtable**, or **Google Sheets** nodes). It **never** auto-replies to factories without human review.

## Setup (3 Minutes)

1. In n8n, open **Workflows → Import from File** and select [`workflow.json`](./workflow.json).
2. Set these environment variables in n8n (or swap the HTTP nodes with your native OpenAI / Anthropic / Slack / Notion credentials):
   - `OPENAI_API_KEY` (or point the URL to any OpenAI-compatible model endpoint)
   - `SLACK_WEBHOOK_URL` (replace with Notion / Odoo / HubSpot node if preferred)
   - `CHATAPI_WEBHOOK_SECRET` *(optional, for HMAC-SHA256 verification)*
3. Activate the workflow and copy your production n8n Webhook URL (`https://your-n8n.example.com/webhook/chatapi-supplier-wechat`).
4. Register that Webhook URL in [ChatAPI Webhooks](https://chatapi.site/webhooks) (or via the `upsert_webhook` MCP tool) for `message.received`.

## Optional: Pulling Original QC Photos & Proforma Invoice PDFs

When `$json.has_media === true`, add an **HTTP Request** node in n8n to fetch the lossless original image or PDF/Excel file (up to 100 MB):

```http
GET https://chatapi.site/v1/messages/{{ $json.message_id }}/media
Authorization: Bearer YOUR_CHATAPI_API_KEY
```

## Optional: Using n8n's Native MCP Client Tool Node

If you run an **n8n AI Agent** node, you can also attach ChatAPI directly as an **MCP Client Tool** with:
- **Endpoint URL**: `https://chatapi.site/mcp`
- **Transport**: Streamable HTTP
- **Auth**: Bearer `CHATAPI_API_KEY` (or OAuth 2.1)

For safety on scheduled agents, restrict tool access to read-only tools (`list_accounts`, `list_conversations`, `list_messages`, `get_message_media`, `list_contacts`) and require human confirmation before calling `send_text_message` or `send_file_message`.
