# AGENTS.md

Canonical instructions for anyone, human or AI, working in this repository. `CLAUDE.md` and
`.github/copilot-instructions.md` are thin pointers back here: edit **this** file, not those.

## What this is

Live Sass Compiler is a VS Code extension, published as `glenn2223.live-sass` to the Visual Studio
Marketplace and Open VSX, that compiles Sass and SCSS to CSS as files are saved. It is written in
TypeScript, bundled with Rollup into `out/extension.js`, and compiles with
[`sass-embedded`](https://www.npmjs.com/package/sass-embedded), which runs Dart Sass's native
compiler. User documentation lives in `README.md` and `docs/`; contributor guidance in
`CONTRIBUTING.md` and `docs/standards/`.

## Where things are

| What                                       | Where                                           |
| ------------------------------------------ | ----------------------------------------------- |
| Activation entry point                     | `src/extension.ts`                              |
| Lifecycle: watchers, change routing        | `src/appModel.ts`                               |
| Finding, classifying and naming Sass files | `src/Files/`                                    |
| Compiling and post-processing (autoprefix) | `src/Compilation/`                              |
| VS Code integration: settings, UI, output  | `src/VsCode/`                                   |
| Shared types                               | `src/Interfaces/`, `src/Enums/`                 |
| Test runner and the sample workspace       | `src/test/` (`src/test/sample/`)                |
| User documentation                         | `README.md`, `docs/settings.md`, `docs/faqs.md` |
| Contributor standards                      | `docs/standards/`                               |
| AI-facing instructions and memory          | `ai/`, see [ai/README.md](ai/README.md)         |
| CI and publishing                          | `.github/workflows/`                            |
| Build configuration                        | `rollup.config.ts`, `src/tsconfig.*.json`       |

Settings are read through `src/VsCode/Settings.ts` from the `liveSassCompile.settings.*` namespace;
`docs/settings.md` is their reference and `package.json` (`contributes.configuration`) their
schema. Change all three together.

## Commands

| Command                     | What it does                                                      |
| --------------------------- | ----------------------------------------------------------------- |
| `npm ci`                    | Installs the exact dependencies in `package-lock.json`            |
| `npm run lint`              | ESLint over `src/`                                                |
| `npm run rollup`            | Builds the production bundle, `out/extension.js`                  |
| `npm run vscode:prepublish` | Cleans `out/`, lints and builds: what packaging runs              |
| `npm test`                  | Compiles the tests, builds a test bundle and runs them in VS Code |

`npm test` downloads the VS Code version `src/test/runTest.ts` names and runs every `*.test.ts` in
its Extension Host against `src/test/sample/`. On Linux without a display, run it under
`xvfb-run -a`. To check the compiler alone, `npx sass input.scss output.css` runs the same Dart Sass.

## Code conventions

- **Comments explain why, not what.** Prefer clear names and small functions.
- **Formatting follows `.prettierrc`** (four spaces, 80 columns). Format the files you change with
  Prettier rather than by hand.
- **TypeScript is strict** (`src/tsconfig.rollup.json`); ESLint (`eslint.config.mjs`) must pass.
- **Keep VS Code at the edge.** Path, file-classification and compilation logic in `src/Files/` and
  `src/Compilation/` should stay testable without driving the UI; `src/VsCode/` adapts it to VS Code.
- **A workspace's settings are untrusted input.** They decide which files are read and where CSS is
  written. The extension does not run in Restricted Mode; keep it that way.
- **Never commit secrets.** No tokens, credentials or `.env` files, in code, tests or docs.

Full detail: [docs/standards/code-style.md](docs/standards/code-style.md).

## Git conventions

- **Branches:** short kebab-case names that say what changes (`fix-publish`, `dep-bumps-march2026`).
- **Commits:** an imperative subject in plain English, such as
  `Fix VSIX filename format in publish workflow`; a body for the why. Commits made with AI
  assistance keep the `Co-Authored-By` trailer.
- **Pull requests:** squash-merged. The pull request title becomes the commit subject, so write it
  as one; keep a mechanical change in a pull request of its own.
- **Which branch:** `master` is the default branch and is where releases are tagged; `next` is the
  pre-release line. See [docs/standards/git.md](docs/standards/git.md#branches) before you branch.
- **Hand off on local checks:** `npm run vscode:prepublish` and `npm test` pass before a pull
  request is opened.

## Testing

Every behaviour change ships with a focused test in a `*.test.ts` beside the module it covers, and
every bug fix with a regression test. Assert on observable results (the CSS written, the file list
found) rather than private details. See [docs/standards/testing.md](docs/standards/testing.md).

## Docs index

| File or folder     | Purpose                                                         |
| ------------------ | --------------------------------------------------------------- |
| `README.md`        | Users: features, installation, usage. Also the Marketplace page |
| `docs/settings.md` | Users: every setting and command                                |
| `docs/faqs.md`     | Users: common questions                                         |
| `CHANGELOG.md`     | Users: what changed in each release                             |
| `CONTRIBUTING.md`  | Contributors: setup, checks, pull requests, releases            |
| `SECURITY.md`      | Reporting a vulnerability, and what the extension trusts        |
| `docs/standards/`  | Git, code style, testing and documentation conventions          |
| `ai/`              | Engineering principles and memory for AI agents                 |

## Engineering principles

Git/DevOps, SOLID, risk-based testing, DRY and KISS, applied to this repository:
[ai/instructions/engineering-principles.md](ai/instructions/engineering-principles.md). **Standing
instruction, from the first message of every session:** call out when a request, an existing
pattern, or something the user proposes goes against one of these. Say so plainly rather than
complying silently, and give a real recommendation, not a neutral list of trade-offs, when asked for
an opinion.

## AI-specific context

See [ai/README.md](ai/README.md). Nothing under `ai/` may hold a secret, and the repository never
records tasks someone still has to do: those belong in issues or discussions.
