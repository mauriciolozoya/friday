# F.R.I.D.A.Y.

F.R.I.D.A.Y. is a private, single-owner personal assistant prototype. It is not a public SaaS product.

## Current foundation

- Static web interface and installable PWA shell.
- Supabase Auth for account sessions.
- Private conversations and messages protected by row-level security (RLS).
- Manual personal-memory create, edit, list, and delete.
- Action-approval records. Approving a record currently stores the decision; it does not execute an external action.
- A Supabase Edge Function named `friday-chat` that validates the user session, checks conversation ownership, enforces request limits, and contains provider adapters.
- Experimental foreground speech recognition and spoken replies when supported by the browser.

## Not ready yet

- Live AI responses: no provider API key is configured in the project.
- Automatic memory extraction and curation.
- Real multi-provider orchestration or multi-agent collaboration.
- External actions such as sending messages, making purchases, or changing other services.
- Reliable wake-word listening while the app is in the background, especially on iOS.
- End-to-end verification of signup/email confirmation, multi-account isolation, provider calls, rate limits, and physical iPhone behavior.

The interface showing a provider name or an adapter does not mean that provider is connected or operational.

## Architecture

- Frontend: static HTML, CSS, and JavaScript; Supabase JS client loaded from a pinned CDN version.
- Backend: Supabase Auth, Postgres, RLS, and the `friday-chat` Edge Function.
- AI provider selection is disabled by default. Do not enable a provider until its current pricing, free quota, model availability, and API key handling have been verified.
- Backend secrets belong only in Supabase Edge Function secrets. Never commit API keys, service-role keys, or other secrets to this repository or place them in frontend code.

## Development status

Active development branch: `friday-foundation`.

Pull request #1 is a draft. The `main` branch and GitHub Pages deployment have not been updated by this work. Supabase changes already applied to the connected project are documented in `docs/SECURITY_REVIEW.md`.

## Safety and privacy boundaries

- Keep the project private and single-owner unless the product direction is explicitly changed.
- Preserve RLS and verify ownership checks whenever adding tables, functions, or data flows.
- Require explicit user approval before external, destructive, financial, or publication actions.
- Do not treat an approval record as execution authorization for an unimplemented action runner.
- Do not add paid services or activate billing without explicit authorization.

## Verification

The repository's GitHub Actions workflows run frontend syntax checks, structural/security smoke checks, Supabase Edge Function type checking, and CodeQL analysis. Passing these checks is not a substitute for real account, browser, provider, or penetration testing.

See [docs/SECURITY_REVIEW.md](docs/SECURITY_REVIEW.md) for verified controls, outstanding tests, and deployment boundaries. See [docs/AUTOMATIC_MEMORY_DESIGN.md](docs/AUTOMATIC_MEMORY_DESIGN.md) for the privacy-first proposal for future automatic memory.
