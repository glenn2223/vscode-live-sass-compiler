# Contributing

Thanks for helping improve Live Sass Compiler. Keep changes small and independently testable, and
follow [AGENTS.md](AGENTS.md) and the standards in [docs/standards](docs/standards/).

For a question or an idea, start a
[discussion](https://github.com/glenn2223/vscode-live-sass-compiler/discussions). For a bug, open an
[issue](https://github.com/glenn2223/vscode-live-sass-compiler/issues/new/choose). For a security
problem, see [SECURITY.md](SECURITY.md): never a public issue.

## Prerequisites

- Node.js 22 or later (24 LTS is recommended), and npm
- VS Code 1.110 or later
- Git

## Set up

```sh
git clone https://github.com/glenn2223/vscode-live-sass-compiler.git
cd vscode-live-sass-compiler
npm ci
```

Choose the branch to start from as [docs/standards/git.md](docs/standards/git.md#branches) says:
`next` for a fix or feature for the open pre-release line, `master` for repository-wide process and
documentation.

To try a change, open the folder in VS Code and press `F5` (the **Launch Extension** configuration).
It builds a test bundle and opens an Extension Development Host. **Launch Tests** runs the tests
against `src/test/sample/` with a debugger attached.

## Check a change

```sh
npm run vscode:prepublish
npm test
```

`vscode:prepublish` cleans `out/`, lints and builds the production bundle. `npm test` builds a test
bundle and runs every test in VS Code; on Linux without a display, run `xvfb-run -a npm test`.
Format the files you changed with `npx prettier --write <files>`. See
[docs/standards/testing.md](docs/standards/testing.md) for what to test and where tests go.

When you change a setting, change `package.json` (`contributes.configuration`), the code that reads
it and [docs/settings.md](docs/settings.md) together, and add the change to `CHANGELOG.md`.

## Pull requests

Complete the pull request template: why the change is needed, what it changes, and exactly what you
verified. Before merging, the branch is brought up to date with its base and the checks run again.
Pull requests are squash-merged, so the title becomes the commit subject: write it as one. Put a
mechanical change (formatting, a regenerated lockfile) in a pull request of its own.

Never put tokens, credentials or private configuration in an issue, test, log or commit.

## Workflows and dependencies

- `npm ci` installs exactly what `package-lock.json` pins. Change dependencies with `npm install` and
  commit the lockfile in the same pull request, in a commit of its own.
- Dependabot opens monthly pull requests against `next` for npm packages and GitHub Actions, and
  security updates against `master` as advisories are published (`.github/dependabot.yml`).
- Read a workflow under `.github/workflows/` before changing it. Its header comment should say what
  it runs, where, with which permissions and how it is gated; keep that comment current with it.

## Releases

The Marketplace accepts only `major.minor.patch` versions, so, as VS Code recommends, an **odd minor
is a pre-release** (7.1.x) and an **even minor is a release** (7.2.x). A pre-release is tagged on
`next`; a release on `master`.

A release is made by publishing a GitHub release:

1. On a branch, raise the version in `package.json` (and `package-lock.json`), and move the
   changelog's entries under the new version with today's date and its compare link.
2. Merge that pull request.
3. Draft a GitHub release from `.github/release-template.md`: tag `v` + the version, on `next` for a
   pre-release or `master` for a release, with **Set as a pre-release** ticked exactly when the
   minor is odd. Publish it.

Publishing the release starts `.github/workflows/publish.yml`, which builds, packages and publishes
the extension to the Marketplace and Open VSX. Read it for what it checks before it publishes and
how it signs in.

A release tag names one commit for good. Never move or reuse one; if a release run fails because of
the code, fix it and release the next patch version.
