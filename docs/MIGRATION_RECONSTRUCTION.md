# Migration reconstruction note

The live Supabase migration history contained two early migration records whose SQL files were absent from the Git repository:

- `20261213024113_secure_conversation_ownership_and_rls`
- `20261213024129_index_conversation_owner`

The files have now been restored on `friday-foundation` using the live database catalog as the source of truth: table columns and identity definitions, foreign-key actions, RLS policies, and index definitions were queried directly.

These are **reconstructed, reproducible migration sources**, not byte-for-byte recovery of the original SQL. The reconstructed sequence creates the current baseline schema and indexes, after which the already tracked later migrations add message write restrictions, the private rate limiter, and the RLS defense-in-depth setting. A final migration adds the missing `messages.created_at` default discovered during this review.

The migration files were not replayed against the existing project because their versions are already recorded as applied. The live database schema was independently inspected and the timestamp-default fix was applied and verified separately.

Before using these files to provision a fresh environment, run the full migration chain against a disposable Supabase project and compare its resulting schema, policies, constraints and indexes with the production catalog. Do not reset or recreate the connected project as part of this check.
