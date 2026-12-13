# F.R.I.D.A.Y. — Provider setup

The `friday-chat` Supabase Edge Function is deployed with JWT verification enabled. The public web app never receives provider credentials or Supabase secret keys.

## Current state

- Function: `friday-chat` (version 4)
- Authentication: Supabase gateway JWT verification plus server-side session validation with Supabase Auth
- Ownership: the function verifies that the requested conversation belongs to the authenticated user
- Persistence: user and assistant messages are written by the trusted backend
- Abuse controls: atomic server-side limit of 10 requests per user per 10-minute window
- Request controls: 12 KB body cap, 8,000-character user message cap, bounded conversation history, 1,000-token provider output cap, 30-second provider timeout
- Browser access: only the production GitHub Pages origin is allowed by CORS
- Provider protocol: OpenAI-compatible Chat Completions endpoint
- Provider credentials: not configured yet; chat returns HTTP 503 until a provider is added

## Add a provider later

In Supabase Dashboard, open **Edge Functions → Secrets** for the project and add these secrets directly there. Never paste API keys into GitHub, frontend code, or this chat.

| Secret | Purpose | Example format |
|---|---|---|
| `AI_API_KEY` | Provider API key | Secret supplied by the provider |
| `AI_MODEL` | Exact model identifier | Provider-specific model name |
| `AI_BASE_URL` | Optional API root; omit for OpenAI | `https://api.openai.com/v1` |

The function sends a request to `{AI_BASE_URL}/chat/completions`. Choose a provider that explicitly supports this API format. Confirm its current free-tier quotas, data handling terms, and model availability before using it. Do not enable billing without the owner's explicit approval.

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
- The frontend branch is not published; the draft pull request remains unmerged.
- Multi-provider routing, streaming, usage/cost accounting and independent security testing remain future work.
