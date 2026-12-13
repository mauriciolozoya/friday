# F.R.I.D.A.Y. — Build plan (free-first)

## Goal
Deliver an installable iPhone PWA with private conversations, a secure AI gateway, five-provider collaboration, coordinated specialist agents, user-controlled memory, research with citations, voice and educational media.

## Verified foundation
- GitHub repository: `mauriciolozoya/friday`; development branch: `friday-foundation`; draft PR #1 targets `main`. The branch is not merged or published.
- Supabase Auth + Postgres with RLS ownership checks on conversations and messages.
- Client can create/read only its own conversations and insert only user-authored messages in its own conversations.
- Frontend shell, email sign-up/sign-in, conversation list, PWA manifest and service worker exist; app logic is an external module under a CSP that disallows inline scripts.
- Supabase Edge Function `friday-chat` version 6 is ACTIVE with JWT verification enabled.
- Function validates the caller session and conversation ownership, enforces request/body limits, bounds history/output, applies an atomic per-user limit (10 requests / 10 minutes), uses timeouts, and stores messages through a trusted server path.
- Spanish-first system instruction defines F.R.I.D.A.Y.'s identity, evidence discipline and capability boundaries.
- GitHub Actions quality checks pass on the current development branch head; the latest CodeQL scan is pending.
- A database default now supplies `messages.created_at` when trusted backend inserts omit it.
- The two missing early migration sources have been reconstructed on the development branch from the live schema catalog and documented as reconstructions.

## Architecture
1. **Client/PWA:** static GitHub Pages app. Only Supabase publishable key is client-side.
2. **Identity/data:** Supabase Auth + Postgres RLS; owner isolation.
3. **AI gateway:** authenticated Edge Function with ownership checks, rate limiting, bounded inputs/history/output and safe errors.
4. **Provider adapters:** native Gemini and OpenAI-compatible adapters exist. Only Gemini currently advertises a free API tier among the five agreed services. OpenAI, Claude, Perplexity and DeepSeek remain disabled unless a future verified $0 grant/credit is available. No paid fallback.
5. **Multi-agent reasoning:** bounded planner/researcher/critic/verifier/synthesizer stages, evidence mapping and hard usage controls.
6. **Memory/research:** opt-in memory, provenance, inspect/edit/delete controls and verified source links.
7. **Voice/media:** browser speech APIs first where supported; 3D educational module later.

## Acceptance tests
- Two real test accounts cannot read/write each other's conversations.
- Automated static checks validate frontend syntax, PWA assets, UI hooks, migration chain presence, timestamp default and key security invariants.
- Sign-up, email confirmation, sign-in, sign-out and session restoration work.
- A signed-in user can send a message, receive an AI response and reload history.
- Rate limiting rejects the 11th request within the same 10-minute window.
- No provider or Supabase secret appears in frontend assets or Git history.
- Provider failure and timeout produce safe errors without losing conversation integrity.
- Reconstructed migrations replay successfully in a disposable project and match the inspected schema.

## Free-first constraints
- Initial budget is $0. Free tiers have quotas and can change; unlimited/permanent free service is not guaranteed.
- Never enable billing, paid plans, paid domains or paid services without explicit approval.
- Never request API keys in chat; the owner enters the secret directly in Supabase Edge Function Secrets.
- Do not merge to `main`, publish, or change production routing without separate approval.

## Current blockers / owner actions
- No provider API is configured. The Gemini adapter is ready for credentialed testing, but free-tier model limits and data-use terms must be reviewed first. Free consumer chat plans do not establish free API access.
- Official API free access is not currently verified for OpenAI (for this Go account), Claude, Perplexity or DeepSeek.
- Real email confirmation and end-to-end auth/chat tests require the owner to use a mailbox and test account.
- Cross-account isolation requires two independently authenticated accounts.
- Production publication requires explicit approval.

## Engineering rules
- Work only on `friday-foundation` until reviewed.
- Never commit API keys, passwords, OAuth tokens, service-role keys or secret keys.
- Keep Edge Function JWT verification enabled.
- Validate ownership server-side even with RLS.
- Test every backend/database change.
- Distinguish implemented, deployed, tested and published.
