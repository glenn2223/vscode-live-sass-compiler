# /ai

Shared context for AI agents working in this repository, kept apart from `docs/` because it is
written to be loaded into an agent's context rather than read top to bottom. Start at
[AGENTS.md](../AGENTS.md); this folder holds what it points to.

```text
ai/
├── README.md         this file
├── instructions/     task or judgment guidance that is not a procedure
└── memories/         durable facts worth carrying between sessions
```

## Rules for this folder

- **Never store a secret here.** No tokens, credentials, passwords or environment files. This folder
  is public.
- **`memories/` holds durable, project-level facts** an agent would otherwise re-derive every
  session: decisions, gotchas, "don't do X because Y happened". It is not a log or a to-do list.
  Correct or remove an entry that goes stale rather than adding a correction beside it.
- **No pending work.** Nothing here (or anywhere in the repository) records what someone still has
  to do or has done: a setting to change, a token to revoke, a branch to delete. That goes in an
  issue or a discussion.
- What a person needs (user guidance, contributor setup, a design decision) belongs in `docs/` or
  the root documents, not here.

Add to this folder when a real, recurring need shows up, not ahead of it. Keep
`memories/engineering-principles.md` in step with `instructions/engineering-principles.md`.
