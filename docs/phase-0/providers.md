# Provider Shortlists & Adapter Contracts (Phase 0)

Status: contracts **defined**, live sandbox spikes **blocked on credentials**. Selecting final vendors is an operator decision (see Open questions in [decisions.md](./decisions.md)).

## Payments

| Candidate | Model | Notes |
|---|---|---|
| Zarinpal (proposed first) | REST + callback; merchant id | Sandbox requires merchant credentials |
| Zibal / IDPay / NextPay | REST + callback | Same contract shape |

### Adapter contract

```ts
interface PaymentProvider {
  requestPayment(input: {
    orderId: string;         // internal order id
    amountRial: number;      // integer Rial
    callbackUrl: string;     // https://<site>/api/webhooks/payments/<provider>
    description: string;
  }): Promise<{ gatewayUrl: string; authority: string }>;

  verifyPayment(input: {
    authority: string;
    amountRial: number;
  }): Promise<{ refId?: string; status: "paid" | "failed" | "pending" }>;
}
```

Rules (binding): webhook/verify handler is idempotent (`payment_events` dedupe by
authority + status), re-queries the provider on uncertainty, and drives the order
state machine (`pending → paid | failed | refunded`). Never trust client-submitted
amounts; re-read the order from the DB.

## SMS

| Candidate | Notes |
|---|---|
| Kavenegar / Melipayamak-class | Iranian aggregators, per-message pricing |

```ts
interface SmsProvider {
  send(input: { to: string; templateId: string; tokens: Record<string, string> }): Promise<{ providerMessageId: string }>;
  sendOtp(input: { to: string; code: string; ttlSeconds: number }): Promise<void>;
}
```

Used for: auth OTP (Phase 3), order status, low-stock, lead alerts (Phase 8). Fallback
channel for OTP if SMS fails: email magic link.

## Messaging bridge (Telegram primary, WhatsApp optional)

- **Telegram Bot API** (webhook mode): free, first-class API, good for Iranian market.
  - Bot receives `/start`, `reply`, `/status`, `/assign` commands from staff; webhook
    endpoint `POST /api/webhooks/telegram` verifies `X-Telegram-Bot-Api-Secret-Token`.
- **WhatsApp Business Platform** via an official BSP: conversation-based pricing;
  requires business verification. Optional Phase 8 addition.

```ts
interface MessagingProvider {
  sendMessage(input: {
    chatId: string;
    text: string;              // Persian summary, no non-volunteered PII
    replyMarkup?: unknown;
  }): Promise<{ providerMessageId: string }>;
  // outbound only from events; inbound handled by provider-specific webhooks
}
```

Delivery contract: `message_outbox` rows with statuses queued → sent → delivered /
failed; retry with backoff via Workflow SDK (DR-006); deep link to the admin
transcript in every conversation summary.

## AI

- OpenAI-compatible first (covers many managed endpoints), Anthropic + Google
  adapters later; self-hosted OpenAI-compatible server (vLLM/Ollama) as the
  reachability fallback. Credentials server-side only; per-feature rate and spend caps.

```ts
interface AiProvider {
  complete(input: {
    messages: ChatMessage[];
    model: string;
    temperature?: number;
    maxTokens?: number;
  }): Promise<{ text: string; usage: AiUsage }>;
  completeStream(input: ChatInput): AsyncIterable<ChatChunk>;
  embed(input: { texts: string[]; model: string }): Promise<number[][]>;
}
```

## Storage

- S3-compatible API (Supabase Storage first; ArvanCloud/MinIO fallbacks). Signed
  uploads, server-side image optimization, immutable object keys.

## Spike statuses (honest)

| Spike | Status | Blocker |
|---|---|---|
| Payment sandbox (Zarinpal) | ⏳ not run | merchant id required |
| SMS sandbox | ⏳ not run | provider account/API key required |
| Telegram bot end-to-end | ⏳ not run | bot token required (BotFather) |
| pgvector retrieval | ⏳ not run | local Postgres/pgvector unavailable (Docker daemon off) |
| Supabase Auth phone OTP | ⏳ not run | Supabase project + SMS credentials |
