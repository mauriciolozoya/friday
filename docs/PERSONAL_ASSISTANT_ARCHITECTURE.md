# Personal assistant architecture and acceptance criteria

This document defines the private, owner-only product. It supersedes any generic SaaS or public multi-user direction.

## Interaction contract
- The owner can use text or voice from the iPhone.
- Spoken output uses an available Spanish voice, preferring Mexican Spanish. The device controls the actual installed voice and timbre.
- Foreground wake phrase is an experimental convenience, not a guaranteed always-on system feature.
- If speech recognition is unavailable, text entry and iOS keyboard dictation remain usable.
- The assistant must identify itself as F.R.I.D.A.Y. and must never claim a tool action succeeded until its result is confirmed.

## Autonomy contract
Allowed without per-step approval: internal planning, analysis, summarization, searching public information, comparing sources, drafting, and preparing an action.
Approval required immediately before: sending or publishing, purchases/payments, deleting or overwriting important data, changing account/security settings, granting permissions, or sharing personal information with an external service.
Approval UI must identify the exact action, destination/account, data to be sent, and expected impact. A general permission is not blanket consent for unrelated future actions.

## Memory contract
Memory should be structured rather than a raw transcript dump:
- category and concise fact
- source conversation/message and capture date
- last confirmed date and confidence
- sensitivity class and review status
- optional expiration or revalidation date
- owner edit/delete controls and export path

Auto-capture rules:
- Save useful stable preferences, ongoing projects, goals and explicitly stated facts.
- Deduplicate and reconcile changed facts; keep provenance and do not silently overwrite conflicting facts.
- Do not auto-save passwords, API keys, authentication codes, financial account identifiers, or sensitive personal categories.
- Ask before retaining sensitive information.
- Allow “remember this”, “do not remember this”, “correct that”, and “delete that memory”.
- Never infer a sensitive trait and store it as fact.

## Multi-model contract
- The central orchestrator owns the plan and final answer.
- Specialists receive only the minimum task context needed.
- Use a critic/verifier when stakes or uncertainty justify the extra call.
- Resolve disagreement by evidence quality, recency and source authority, never by majority vote.
- Keep provider-specific credentials server-side; disabled providers are not called.
- Hard limits: per-provider timeout, token/output budget, request quota and a global $0 cost guard.
- If no free API provider is configured, report that the AI backend is not connected; do not simulate collaboration.

## iPhone voice acceptance
- User explicitly starts and stops microphone access.
- The interface shows whether listening is active and why it stopped.
- It suspends listening when the page becomes hidden.
- Wake phrase is recognized only while foreground recognition is active.
- A spoken response can be turned off.
- No background/locked-screen wake-word promise is made for the PWA.

## Security and operations
- One-owner account model does not justify removing authentication or RLS.
- Keep secrets out of browser code and Git.
- Use least privilege for every connector.
- Record approval and outcome for consequential actions.
- Maintain backup/export and recovery before storing extensive personal memory.
- No paid plan, billing, public deployment or production merge without separate owner approval.

## Current state snapshot
- Existing: private auth/chat foundation, owner-scoped RLS, authenticated Edge Function, request limits, PWA shell.
- Added in this development revision: opt-in foreground speech recognition controls, spoken replies, owner-only personal memory table with RLS and manual create/edit/delete UI, and an owner-only approval inbox/RPC for recording decisions. The approval inbox does not execute external actions.
- Not yet implemented: automatic memory extraction/curation, connecting approval decisions to an action executor, multi-provider orchestration, external tool actions, native iOS background wake word.
- Not yet verified on a physical iPhone: actual speech-recognition availability, voice choice, wake phrase reliability and spoken response behavior.
- Not deployed: this branch remains a development branch and PR #1 remains unmerged.
