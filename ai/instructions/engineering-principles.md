# Engineering principles: house rules

Git/DevOps, SOLID, risk-based testing, DRY and KISS, applied to this repository rather than as
textbook definitions. The mechanics (how ESLint and Prettier are configured, branch and commit
rules, how tests run) are in `docs/standards/`. This file is the judgment layer above them: when and
why, and how each principle applies to documentation as well as code.

## Standing instruction: call out deviations

**Whenever a request, an existing pattern, or something the user proposes conflicts with a principle
below, say so and give a real recommendation.** Do not comply silently, and do not answer "what do
you think?" with a neutral list of trade-offs. This applies from the first message of every session.

## Git and DevOps

- **Keep branches short-lived** and scoped to one reviewable change. `master` and `next` are the
  only long-lived branches (see `docs/standards/git.md`); any other branch that outlives its pull
  request is drift.
- **Every change to `master` or `next` goes through a pull request** whose checks ran on the final
  commit, including release fixes. A commit pushed straight to a release branch was never reviewed
  or tested.
- **Publishing is a separate, deliberate step from merging.** A release is a published GitHub
  release, built and published by `.github/workflows/publish.yml`. Never tag, create a release or
  publish on someone's behalf.
- **A tag names one commit for good.** Never move or reuse a release tag: users, the registries and
  the changelog all point at it. If a release run fails, fix forward with a new patch version.
- **Make authorship traceable.** Commit subjects say what changed, bodies say why, and commits made
  with AI assistance carry the `Co-Authored-By` trailer.

## SOLID

Use SOLID as pressure toward clear boundaries, not as a reason to add an interface for every class.

- **Single responsibility**: finding files (`SassFileCollector`), deciding what a file is
  (`SassFileClassifier`), naming outputs (`SassPathResolver`), compiling (`SassCompiler`) and
  showing results (`src/VsCode/`) change for different reasons; keep them apart.
- **Dependency inversion**: path and compilation logic should not need a running VS Code to test.
  Push VS Code API calls to `src/VsCode/` and pass plain values in.
- **Docs follow the same rule**: user guidance (`README.md`, `docs/settings.md`), contributor
  process (`CONTRIBUTING.md`, `docs/standards/`) and security (`SECURITY.md`) each have one audience.

## Testing and quality

Tests ship with the behaviour they cover, in the same pull request; strict test-first is not
required. Prioritise what could write CSS to the wrong place, compile the wrong set of files, drop a
user's setting, or ship a broken VSIX. Every bug fix gets a regression test. Coverage is a
diagnostic, not the goal. Record exactly what was verified, and what was not, in the pull request.

## DRY

- **One owner per decision.** A setting's meaning is in `docs/settings.md` and its schema in
  `package.json`; a workflow's behaviour belongs in its own header comment. Link to the owner
  rather than restating it, so the copies cannot drift.
- **Don't duplicate logic**: glob matching, path resolution and partial detection each have one
  implementation, used by both "compile all" and a single changed file.

## KISS

- **Don't build for hypothetical needs.** Add an abstraction, setting or tool when a real problem
  needs it.
- **Prefer what VS Code and npm already provide** over custom machinery.
- **Keep documentation proportional.** Durable behaviour and process belong in the repository;
  transient coordination (what is pending, who does what next) belongs in issues and pull requests.
