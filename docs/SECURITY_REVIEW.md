# F.R.I.D.A.Y. — Security review

Last reviewed: 2026-12-14

## Verified controls

- `public.conversations` and `public.messages` have RLS enabled.
- Conversation ownership policies restrict authenticated users to their own conversations.
- Message reads are restricted to conversations owned by the current user.
- Authenticated clients can insert only `role = 'user'` messages in their own conversations; assistant/system writes are reserved for the trusted backend.
- The `friday-chat` Edge Function is deployed at version 7 with gateway JWT verification enabled.
- The function validates the access token with Supabase Auth and checks conversation ownership before accessing history.
- Request bodies are capped at 12 KB; user messages at 8,000 characters; history is bounded; provider output is capped; external calls have timeouts.
- The AI gateway applies an atomic limit of 10 requests per user per 10-minute window.
- Rate-limit storage is in the non-public `private` schema. RLS is enabled, with no client policies by design. The schema/table privileges are revoked from `anon` and `authenticated`; the RPC is executable only by `service_role`.
- SQL verification confirmed: RLS enabled; anon/authenticated have no SELECT privilege on the rate table; service_role retains SELECT/INSERT/UPDATE; anon/authenticated cannot execute the limiter RPC; service_role can.
- The Supabase advisor reports an informational `RLS Enabled No Policy` notice for this table. This is intentional deny-by-default behavior; do not add client policies.
- The `messages.created_at` NOT NULL column now has a database-side `now()` default. This fixes backend message inserts that omit an explicit timestamp.
- The foreign key `personal_memories.source_conversation_id` now has a covering index (`personal_memories_source_conversation_id_idx`) to address the Supabase performance advisor finding.
- The frontend JavaScript is served as a separate module under a Content Security Policy that blocks inline scripts and frames; the PWA cache version was bumped to invalidate the older cached shell.
- The frontend clears private conversation content and invalidates pending UI requests when the authenticated user changes, preventing stale responses from repainting a previous account's chat. Pending busy state is reset on identity changes. Memory creation, editing, deletion, and approval-response UI callbacks also verify the captured session epoch and user ID after asynchronous work before changing private UI state.
- The gateway includes a native Gemini `generateContent` adapter with a strict free-model allowlist (`gemini-3.8-flash`), disabled-by-default provider selection, and an explicit extra flag before the OpenAI-compatible route can run.
- GitHub Actions quality checks and CodeQL both passed on commit `4890b87553c9157949b31d3626f9f357a269b91e` (quality run 145; CodeQL run 170).
- Supabase health, security and performance checks completed. The remaining informational findings are the intentional private-table RLS notice and unused-index notices; no warning or critical findings were returned.

## Migration reproducibility

- The two early migration source files were missing from Git although their versions were recorded in Supabase history.
- Reconstructed baseline SQL files were restored to the development branch using live catalog definitions for tables, constraints, RLS policies and indexes.
- These are explicitly documented as reconstructions, not byte-for-byte recovery of the original SQL. A disposable-project replay and schema comparison are still required before treating fresh provisioning as fully validated.

## Automatic-memory boundary

- A privacy-first automatic-memory design is documented in `docs/AUTOMATIC_MEMORY_DESIGN.md`.
- Automatic extraction remains design-only and disabled. No conversation content is sent to a provider for memory extraction, and no proposal table or extraction function has been created.
- Provider-based extraction requires explicit user opt-in and a separately configured provider secret. A configured API key alone is not consent.

## Not yet verified

- Real-user sign-up, email confirmation, sign-in, sign-out and session restoration.
- Cross-account isolation using two independently registered accounts.
- Live Gemini request/response, because no Gemini API key has been configured.
- Live OpenAI-compatible provider request/response, because no API key/free-credit authorization is configured.
- Runtime test that the 11th request in a 10-minute window is rejected.
- Independent penetration test and production monitoring.
- Browser testing on physical iPhone Safari and PWA installation.

## Deployment boundary

The work remains on `friday-foundation`. Pull request #1 is a draft. No merge to `main`, GitHub Pages publication, billing activation, or paid service was performed. The Supabase timestamp-default migration was applied to the connected project and verified.
