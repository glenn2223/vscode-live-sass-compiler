# Copilot instructions

The canonical instructions for this repository live in [`AGENTS.md`](../AGENTS.md) at the
repository root. Read that file first; this one exists only so GitHub Copilot picks up project
context automatically.

Project conventions, code style, git workflow and testing rules all live in `AGENTS.md` and the docs
it links to under `docs/standards/`. Do not duplicate them here.

Everything below is Copilot-specific; project and code guidance belongs in `AGENTS.md`, not here.

- Shared agent instructions and memory live under [ai/](../ai/README.md).
- `AGENTS.md`'s pointers into `ai/` are not loaded automatically. Treat its "Engineering principles"
  section, and the file it points to, as required reading every session.
- The Copilot coding agent's environment may not be able to download VS Code. If `npm test` fails
  to download it, say so in the pull request and still run `npm run vscode:prepublish`; never
  report the tests as passing.
