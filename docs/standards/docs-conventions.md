# Documentation conventions

## Sources of truth

- `README.md` is for users: what the extension does, how to install and use it. It is also the
  extension's page on the Marketplace and Open VSX, so link to other files by relative path; vsce
  makes the links absolute when it packages.
- `docs/settings.md` is the reference for every setting and command, and `docs/faqs.md` answers
  common questions. Both are packaged into the VSIX, as the README links to them.
- `CHANGELOG.md` records user-visible changes for each release, with the version, date and a link
  comparing it with the previous release. It is also the changelog shown on the Marketplace.
- `CONTRIBUTING.md` is for contributors: setup, checks, pull requests and how releases are made.
- `SECURITY.md` covers supported versions, private reporting, and what the extension trusts. It must
  never ask anyone to report a vulnerability in a public issue.
- `docs/standards/` holds repository policy. Tool-specific instruction files (`CLAUDE.md`,
  `.github/copilot-instructions.md`) point to `AGENTS.md` and do not repeat it.
- A workflow's header comment describes that workflow. Other documents link to the file rather than
  restating what it does.

A new top-level document that should not be packaged is added to `.vscodeignore`.

## What the repository records

The repository describes how things are and how to set them up again. It never records what someone
still has to do or has done: a token to revoke, a setting to change, a branch to delete, a manual
check to make. Those belong in an issue, a discussion or a pull request.

## GitHub collaboration

Use issues for bugs and scoped work, and discussions for questions and ideas that are not yet work.
A pull request says why a change is needed, what it changes and how it was verified. Link between an
issue, a pull request and a document instead of copying the same explanation into each. Update the
documentation in the same pull request as the behaviour it describes.

## Writing style

- Use concise British English and sentence-case headings.
- Address the reader directly, in the active voice.
- Introduce an acronym on first use unless it is part of a product name.
- Use fenced code blocks with a language for commands and code.
- Link to stable headings or repository-relative files, not line numbers or local paths.
- Give meaningful images alternative text.
- Write for the reader who was not in the conversation: name files, commands and decisions.
- Rewrite a document in place rather than adding corrections beside what it said before.
