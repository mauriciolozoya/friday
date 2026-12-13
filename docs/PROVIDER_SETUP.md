# F.R.I.D.A.Y. — Provider setup

The `friday-chat` Supabase Edge Function is deployed with JWT verification enabled. The public web app never receives provider credentials or Supabase secret keys.

## Current state

- Function: `friday-chat`
- Runtime: Supabase Edge Functions
- Authentication: Supabase Auth user access token, checked again against Auth
- Ownership: the function checks that the requested conversation belongs to the authenticated user
- Persistence: user and assistant messages are written by the trusted backend
- Provider protocol: OpenAI-compatible Chat Completions endpoint
- Provider credentials: not configured yet; chat correctly returns HTTP 503 until configured

## Add a provider later

In Supabase Dashboard, open **Edge Functions → Secrets** for project `tmdedaqgkwxeontnnkac` and add these secrets directly there. Never paste API keys into GitHub, frontend code, or this chat.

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

The backend ignores any client-supplied user identity, validates the access token with Supabase Auth, verifies conversation ownership, limits input to 8,000 characters, retrieves the latest 20 messages, and stores the response. Provider errors are returned as safe, generic messages.

## Not yet complete

- No provider account or key has been configured.
- No live end-to-end chat test has been run with a real user.
- The frontend branch is not published; the draft pull request remains unmerged.
- Rate limiting and usage quotas beyond input length still need a dedicated implementation before exposing the app broadly.
