# F.R.I.D.A.Y. — Provider setup

The `friday-chat` Supabase Edge Function is deployed at version 6 with JWT verification enabled. The public web app never receives provider credentials or Supabase secret keys.

## Current state

- Function: `friday-chat` (version 6, ACTIVE in Supabase)
- Authentication: Supabase gateway JWT verification plus server-side session validation with Supabase Auth
- Ownership: the function verifies that the requested conversation belongs to the authenticated user
- Persistence: user and assistant messages are written by the trusted backend
- Abuse controls: atomic server-side limit of 10 requests per user per 10-minute window
- Request controls: 12 KB body cap, 8,000-character user message cap, bounded conversation history, 1,000-token provider output cap, 30-second provider timeout
- Browser access: only the GitHub Pages origin is allowed by CORS
- Provider protocol: OpenAI-compatible Chat Completions endpoint
- Provider credentials: not configured; live AI chat intentionally returns HTTP 503 until an approved provider is connected
- Timestamp integrity: `messages.created_at` now defaults to `now()`, so backend inserts that omit the timestamp satisfy the NOT NULL constraint

## Multi-provider target

The agreed target remains OpenAI, Gemini, Claude, Perplexity and DeepSeek. No provider is being replaced by Groq or another gateway. A provider will only be enabled after its own API access, exact model, current free quota, data terms and billing behavior have been checked.

Important distinction: free consumer chat access does not imply a free API. The project must not treat an account's free website plan as evidence of free API calls.

The eventual coordinator should:
1. Keep each provider adapter isolated and server-side.
2. Skip any provider that is not explicitly enabled and verified as usable at $0.
3. Use bounded parallel requests and strict per-provider timeouts.
4. Preserve provider identity and report unavailable/failed providers honestly.
5. Compare evidence and contradictions rather than using a simple majority vote.
6. Never enable billing, paid fallback, or paid routing automatically.

## Current single-provider compatibility contract

The current gateway accepts these Supabase Edge Function secrets:

| Secret | Purpose | Example format |
|---|---|---|
| `AI_API_KEY` | Provider API key | Secret supplied by the provider |
| `AI_MODEL` | Exact model identifier | Provider-specific model name |
| `AI_BASE_URL` | Optional API root; omit for OpenAI | `https://api.openai.com/v1` |

The function sends a request to `{AI_BASE_URL}/chat/completions`. This is a temporary single-provider adapter, not the final multi-agent design. Do not add a provider unless it explicitly supports this protocol or a dedicated adapter is implemented.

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

- No provider account or key has been configured.
- No live end-to-end chat test has been run with a real user.
- Multi-provider routing, coordinated critique/synthesis, streaming and usage/cost accounting are not implemented yet.
- Real sign-up, email confirmation and cross-account isolation tests need real test accounts.
- The frontend branch is not published; the draft pull request remains unmerged.
