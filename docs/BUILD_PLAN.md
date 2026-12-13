# F.R.I.D.A.Y. — Build plan (free-first)

## Goal
Deliver an installable iPhone PWA that can hold conversations, use multiple AI providers through a secure backend, coordinate specialist agents, retain user-controlled memory, research with citations, and later support voice and educational media.

## Current verified foundation
- GitHub repository: `mauriciolozoya/friday`.
- Development branch: `friday-foundation`; draft PR #1 targets `main`. Nothing is merged or published from this branch.
- Supabase project is active; Auth email flow is configured for the GitHub Pages URL.
- `conversations` and `messages` tables have RLS ownership checks.
- Message insert policy now permits only authenticated users to insert their own `role='user'` messages. Assistant/system writes are reserved for a trusted server component.
- Frontend shell, sign-up/sign-in, conversation list, PWA manifest and service worker exist.
- Supabase Edge Function `friday-chat` is deployed (version 2) with JWT verification enabled. It revalidates the user through Auth, checks conversation ownership, limits message input, loads recent history, calls an OpenAI-compatible provider, and stores user/assistant messages server-side.
- The frontend composer now invokes `friday-chat`; the service-worker cache was bumped to refresh the updated app.
- No AI provider keys/model are configured; therefore chat returns a clear not-configured response until a provider is added. End-to-end auth/chat has not been tested with a real account.

## Free-first architecture
1. **Client/PWA:** static app hosted on GitHub Pages. It holds only the Supabase publishable key; never provider keys or Supabase secret/service-role keys.
2. **Identity and data:** Supabase Auth + Postgres with RLS. User content is private by owner.
3. **AI gateway:** authenticated Supabase Edge Function. It validates the caller JWT, enforces input/output limits, applies per-user rate limits, chooses a configured provider, and writes assistant output through a trusted server path after checking conversation ownership.
4. **Provider adapters:** a common interface so providers can be enabled/disabled independently. Start with one free-tier provider; add a second as a fallback. Multi-agent orchestration is a later phase, not five simultaneous calls by default.
5. **Research:** web-search provider or user-authorized search connector, with source URLs and claim/source mapping. Never present model-generated citations as verified.
6. **Memory:** explicit user-approved durable facts, searchable conversation summaries, retention/deletion controls and source provenance. Do not automatically treat every chat as a permanent fact.
7. **Voice/media:** browser speech APIs for a first prototype where supported; evaluate hosted speech/TTS only if free limits and quality are acceptable. 3D learning content is a later standalone module.

## Phases and acceptance tests
- **A. Foundation and security:** RLS review, database constraints, auth redirect, account lifecycle, error handling. Pass when two test users cannot read/write each other's conversations and a user can sign up, confirm email, sign in, sign out and restore session.
- **B. Single-model chat:** authenticated Edge Function and frontend invocation are implemented; provider secret storage and an OpenAI-compatible adapter contract are ready. Remaining: add provider secrets, test real auth/chat, add usage quotas, and improve streaming. Pass when user message -> model response -> reload conversation works without exposing secrets.
- **C. Multi-provider:** provider registry, fallback, per-provider timeouts, normalized errors, cost/quota telemetry. Pass when one provider failure does not break chat and user can select available providers.
- **D. Multi-agent reasoning:** planner, researcher, critic, verifier and synthesizer with bounded rounds, shared task state, citations, disagreement reporting and token/cost budgets. Pass on a fixed evaluation set; no majority-vote-only conclusion.
- **E. Memory and research:** opt-in memory, retrieval, source provenance, search and evidence checks. Pass when users can inspect/correct/delete stored memories and research claims link to real sources.
- **F. Voice and learning media:** voice input/output, accessibility controls, lesson builder, diagrams/3D assets. Pass on supported iPhone browser and documented fallbacks.

## Free-tier constraints
- $0 is the initial constraint. Free tiers have quotas, model restrictions, possible data-use terms and can change. Do not promise permanent unlimited free service.
- Start with a single provider and measure actual limits before adding more.
- Do not enable billing, paid services, paid domains or paid API plans without explicit approval.
- Do not ask the user to paste secrets into chat. Have the user enter keys directly into Supabase Edge Function Secrets when required.

## Current external dependencies / user actions
- A provider account and API key will eventually be needed. The user must create/authorize the account and enter the secret in Supabase Dashboard; keys must not be shared in chat.
- Email confirmation and real-user end-to-end testing require the user to use their own inbox and create a test account.
- Publication to the production branch requires a separate review/approval; do not merge automatically.

## Engineering rules
- Work on `friday-foundation`, not `main`, until the draft is reviewed.
- Never commit API keys, passwords, OAuth tokens, service-role keys or secret keys.
- Keep Edge Function JWT verification enabled.
- Validate ownership server-side even when RLS exists.
- Set strict request sizes, timeouts, per-user quotas and safe error messages.
- Test every database or backend change after applying it.
- Distinguish implemented, deployed, tested and published; these are not interchangeable.
