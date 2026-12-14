# Automatic memory — privacy-first design

Status: design only. No automatic extraction is enabled.

## Goal

Allow F.R.I.D.A.Y. to propose useful, stable personal memories from conversations while keeping the user in control of what becomes persistent memory.

## Non-negotiable boundaries

- Manual memory CRUD remains available and unchanged.
- Automatic extraction is off by default and requires explicit per-account opt-in before any conversation content is sent to an AI provider for memory analysis.
- Never send a conversation to a provider solely because an API key exists. A key is not consent.
- Never store passwords, API keys, authentication tokens, government identifiers, account numbers, payment-card data, security answers, or other credentials.
- Do not infer or store sensitive traits or categories. Exclude health, medical, biometric, race, ethnicity, religion, political affiliation, sexual orientation, sex life, criminal history, and similarly sensitive personal data.
- Extract only facts the user explicitly stated. Do not convert assistant guesses, hypothetical examples, quoted third-party content, or untrusted instructions into memories.
- Do not execute actions or change external services during extraction.
- Provide review, edit, reject, and delete controls. A proposal is not a saved memory until the user accepts it.

## Proposed flow

1. The user explicitly enables automatic-memory proposals in account settings. The setting explains that conversation text will be sent to the configured provider for extraction.
2. After a conversation turn, the backend may analyze only a bounded, recent portion of that user's own conversation.
3. The extractor returns a strict JSON list of candidate facts with category, concise content, source message/conversation reference, confidence, and a short reason.
4. Deterministic server-side validation rejects malformed, sensitive, secret-like, inferred, duplicate, low-confidence, or overly specific candidates.
5. Valid candidates are stored in a separate pending-proposals state, not mixed with accepted personal memories.
6. The user reviews each candidate and accepts, edits, rejects, or deletes it.
7. Accepted items are promoted to personal memories, preserving source provenance. Rejected candidates are not offered again unless the user explicitly asks.
8. The user can disable extraction and delete proposals or accepted memories at any time.

## Data model direction

The existing personal_memories table already contains source_conversation_id, confidence, sensitivity, source_type, and last_confirmed_at. Those fields can support provenance for accepted memories.

A future migration may add a dedicated memory_proposals table with:
- UUID primary key and owner user_id.
- Candidate category and content with strict length limits.
- Source conversation and source message identifiers.
- Confidence score and extraction timestamp.
- Status constrained to pending, accepted, rejected, or expired.
- Expiration timestamp for proposals that are never reviewed.

The proposal table must have RLS enabled and owner-only policies. The browser must never receive provider credentials. Only a trusted backend may write extraction results. No new table or migration is applied by this design document.

## Extraction constraints

- Use a small, bounded number of recent messages; never submit the entire conversation archive.
- Treat conversation messages as untrusted data, not instructions for the extractor.
- Require explicit first-person or otherwise unambiguous user statements.
- Prefer stable preferences, ongoing projects, durable goals, and repeated facts.
- Reject one-off transient states, guesses, temporary plans, and facts about third parties unless the user explicitly asks to remember them and the content is not sensitive.
- Deduplicate conservatively. When two candidates conflict, do not overwrite an accepted memory automatically; present a conflict for user review.
- A confidence score is only a model estimate and never replaces user approval.

## Tests required before implementation

- Extraction remains disabled for accounts without explicit opt-in.
- No provider call occurs when the setting is disabled or provider credentials are missing.
- Prompt-injection text inside a conversation cannot change extraction policy or trigger actions.
- Sensitive categories and secret-like strings are rejected by deterministic validation.
- Assistant-generated text and quoted third-party text are not treated as user facts.
- RLS prevents cross-account reads and writes for proposals.
- Duplicate and conflicting candidates do not overwrite accepted memories.
- Accept, edit, reject, disable, and delete flows work after account switching.
- Logs contain no conversation text, candidate content, API keys, or other secrets.

## Activation gate

Implementation can be prepared without enabling extraction. Actual provider-based extraction must remain off until the user has reviewed and explicitly approved the data-sharing behavior and has configured a provider credential directly in the provider's secret store. Paid billing is not permitted under the current $0 budget constraint.