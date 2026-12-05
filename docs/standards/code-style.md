# Code style

Formatting and static checks belong to tools, not to review. Run them rather than formatting by
hand.

## Tools

- **Prettier** formats TypeScript, JavaScript, JSON, YAML and Markdown with `.prettierrc` (four
  spaces, 80 columns). Prettier is not a dependency yet; format the files you change with
  `npx prettier --write <files>`.
- **ESLint** (`eslint.config.mjs`) checks `src/`. `npm run lint` must pass; `npm run
vscode:prepublish` runs it before every build. Change a rule centrally in the configuration rather
  than disabling it inline, and give the reason when an inline disable is unavoidable.
- **TypeScript** is strict for the extension (`src/tsconfig.rollup.json`). Avoid `any`; take
  `unknown` at a boundary and narrow it.
- **Rollup** (`rollup.config.ts`) bundles `src/extension.ts` and its dependencies into one
  CommonJS file, `out/extension.js`, with `vscode` left external. Use ES module syntax in source and
  let Rollup produce the bundle.

## Comments

Comments explain **why**, not what: a constraint, an invariant, or the reason for a workaround that
would otherwise look deletable.

- Don't narrate a fix next to the code. The story of what broke belongs in the commit message or the
  pull request.
- Don't reference an issue, pull request or task in a comment (`// fixes #482`); git history keeps
  that, and the comment goes stale.
- Use TSDoc for an exported API whose parameters, results or side effects are not clear from its
  types and name.
- A wrong comment is worse than none. Update or remove comments with the code they describe.

## Extension boundaries

- Register commands, watchers and listeners through `ExtensionContext.subscriptions` so they are
  disposed on deactivation.
- Keep activation light. The extension activates when a workspace contains Sass; do work when a
  command or setting asks for it.
- Handle multi-root workspaces: settings can differ per folder, and `forceBaseDirectory` and
  `workspacesAreLinked` change which folder a path is relative to.
- Treat a workspace's settings and Sass files as untrusted. They choose which files are read and
  where output is written. Never build a shell command from them.

## Secrets

Never commit a token, credential, `.env` file or generated authentication file, in code, tests or
documentation. A publishing credential never goes in the repository; `.github/workflows/publish.yml`
shows how publishing signs in. If a
secret is ever exposed, revoke it at once, then remove it from history where needed, and record
only the remediation, never the value.
