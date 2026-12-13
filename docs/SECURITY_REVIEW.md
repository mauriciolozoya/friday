# F.R.I.D.A.Y. — Security review

Last reviewed: 2026-12-12

## Verified controls

- `public.conversations` and `public.messages` have RLS enabled.
- Conversation ownership policies restrict authenticated users to their own conversations.
- Message reads are restricted to conversations owned by the current user.
- Authenticated clients can insert only `role = 'user'` messages in their own conversations; assistant/system writes are reserved for the trusted backend.
- The `friday-chat` Edge Function is deployed at version 4 with gateway JWT verification enabled.
- The function validates the access token with Supabase Auth and checks conversation ownership before accessing history.
- Request bodies are capped at 12 KB; user messages at 8,000 characters; history is bounded; provider output is capped; external calls have timeouts.
- The AI gateway applies an atomic limit of 10 requests per user per 10-minute window.
- The frontend JavaScript is served as a separate module under a Content Security Policy that blocks inline scripts and frames; the PWA cache version was bumped to invalidate the older cached shell.
- Rate-limit storage is in the non-public `private` schema. The schema and table privileges are revoked from `anon` and `authenticated`; the RPC is executable only by `service_role`.
- Supabase security advisor query returned no warning/critical findings for its completed security checks at the time of review.

## Outstanding security finding

Supabase's schema/table inventory separately flags `private.ai_rate_limits` because Row Level Security is disabled on that table. The table is in the non-public `private` schema and has no privileges for `anon` or `authenticated`, but defense-in-depth review remains open.

Suggested SQL for owner review (not applied):
```sql
ALTER TABLE "private"."ai_rate_limits" ENABLE ROW LEVEL SECURITY;
```

Before applying, confirm the trusted backend's `service_role` access continues to work. Do not add client-facing policies for this table.

## Not yet verified

- Real-user sign-up, email confirmation, sign-in, sign-out and session restoration.
- Cross-account isolation using two independently registered accounts.
- Live AI provider request/response, because no provider credentials are configured.
- Runtime test that the 11th request in a 10-minute window is rejected.
- CodeQL workflow execution; the workflow has been committed, but no completed check result has been observed yet.
- Independent penetration test and production monitoring.

## Deployment boundary

The work remains on `friday-foundation`. The pull request is a draft. No merge to `main`, GitHub Pages publication, billing activation, or paid service was performed.
