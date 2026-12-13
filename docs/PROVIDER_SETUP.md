# F.R.I.D.A.Y. — Provider setup

The `friday-chat` Supabase Edge Function is deployed at version 7 with JWT verification enabled. The public web app never receives provider credentials or Supabase secret keys.

## Current state

- Function: `friday-chat` (version 7, ACTIVE in Supabase)
- Authentication: Supabase gateway JWT verification plus server-side session validation with Supabase Auth
- Ownership: the function verifies that the requested conversation belongs to the authenticated user
- Persistence: user and assistant messages are written by the trusted backend
- Abuse controls: atomic server-side limit of 10 requests per user per 10-minute window
- Request controls: 12 KB body cap, 8,000-character user message cap, bounded conversation history, 1,000-token provider output cap, 30-second provider timeout
- Browser access: only the GitHub Pages origin is allowed by CORS
- Provider adapters: OpenAI-compatible Chat Completions plus a native Gemini `generateContent` adapter
- Provider credentials: none configured; live AI chat intentionally returns HTTP 503 until a provider with verified free API access is enabled
- Free-tier guard: `AI_PROVIDER=gemini` selects the Gemini adapter; unsupported provider names are rejected rather than silently routed to a paid service
- Timestamp integrity: `messages.created_at` now defaults to `now()`, so backend inserts that omit the timestamp satisfy the NOT NULL constraint

## Free API feasibility (checked 2026-12-12)

The agreed target remains OpenAI, Gemini, Claude, Perplexity and DeepSeek. No provider is being replaced by Groq or another gateway. However, consumer chat access is not the same as API access.

- **Gemini:** the Gemini Developer API currently advertises a free tier for selected models, with rate limits. Google says content from the free tier may be used to improve its products. Check the exact model's current free quota and data terms before use: https://ai.google.dev/gemini-api/docs/pricing
- **OpenAI:** API usage is billed separately from ChatGPT. API credits are currently offered only to eligible paid ChatGPT Pro and Business subscribers; the user's Go plan does not establish eligibility: https://developers.openai.com/api/docs/guides/chatgpt-api-credits
- **Claude:** Anthropic states that the Claude API has no free tier or self-serve trial: https://platform.claude.com/docs/en/about-claude/pricing
- **Perplexity:** its API pricing page bills model tokens and/or tool calls; it is not a free API tier: https://docs.perplexity.ai/docs/getting-started/pricing
- **DeepSeek:** its official API price list bills input/output tokens and related tools; the free consumer app does not make API access free: https://api-docs.deepseek.com/quick_start/pricing/

Therefore, only Gemini currently has a documented $0 API tier among the five. The other four must remain disabled unless a future, verified $0 credit/grant is available without payment details or automatic billing. Do not use browser automation against consumer chat sites as a substitute for an API; it is fragile and may violate service terms.

The first implemented native adapter is Gemini. This is an initial working path, not completion of the five-provider target.

Important distinction: free consumer chat access does not imply a free API. The project must not treat an account's free website plan as evidence of free API calls.

The eventual coordinator should:
1. Keep each provider adapter isolated and server-side.
2. Skip any provider that is not explicitly enabled and verified as usable at $0.
3. Use bounded parallel requests and strict per-provider timeouts.
4. Preserve provider identity and report unavailable/failed providers honestly.
5. Compare evidence and contradictions rather than using a simple majority vote.
6. Never enable billing, paid fallback, or paid routing automatically.

## Current single-provider compatibility contract

### Gemini (currently the only verified free API route)

Set these secrets in Supabase Edge Function Secrets only after you create a Gemini API key and confirm the chosen model remains in the free tier:

| Secret | Purpose |
|---|---|
| `AI_PROVIDER` | Set to `gemini` |
| `GEMINI_API_KEY` | Gemini API key |
| `GEMINI_MODEL` | Must be exactly `gemini-3.8-flash` while that model remains on the free tier |

The adapter calls Google's native `generateContent` endpoint and sends the key in the `x-goog-api-key` header. The key remains server-side. The Edge Function rejects any other Gemini model identifier to avoid accidentally selecting a paid model. The provider defaults to `disabled`; OpenAI requires the additional explicit `AI_OPENAI_FREE_CREDITS_VERIFIED=true` server secret as well as `AI_PROVIDER=openai`. Do not set that flag unless free credits are confirmed and auto-recharge is disabled.

### OpenAI-compatible adapter (disabled unless separately verified $0 access)

| Secret | Purpose |
|---|---|
| `AI_PROVIDER` | Omit or set to `openai` |
| `AI_API_KEY` | Provider API key |
| `AI_MODEL` | Exact model identifier |
| `AI_BASE_URL` | Optional API root; omit for OpenAI |

The OpenAI-compatible adapter sends a request to `{AI_BASE_URL}/chat/completions`. This adapter is not permission to use a paid API. The gateway does not automatically switch providers or use paid fallback.

## Secret handling

In Supabase Dashboard, open **Edge Functions → Secrets** for the project and add credentials directly there. Never paste API keys into GitHub, frontend code, or this chat. Supabase documents that Edge Function secrets are accessed through `Deno.env.get(...)` and do not require a redeploy after a secret is added: https://supabase.com/docs/guides/functions/secrets

## Request contract

Authenticated browser request:

```json
{
  "conversation_id": 123,
  "message": "Hola, F.R.I.D.A.Y."
}
```

The backend ignores any client-supplied user identity, validates the access token, verifies conversation ownership, limits request size and per-user frequency, bounds history, and stores the response. Provider errors are returned as safe, generic messages.

## Remaining work

- No provider account or key has been configured; the Gemini adapter has only been statically/type checked, not exercised with a live credential.
- No live end-to-end chat test has been run with a real user.
- Four of the five official API routes currently lack a verified free tier for this project.
- Multi-provider routing, coordinated critique/synthesis, streaming and usage/cost accounting are not implemented yet.
- Real sign-up, email confirmation and cross-account isolation tests need real test accounts.
- The frontend branch is not published; the draft pull request remains unmerged.
