# Git conventions

## Branches

Two branches are long-lived:

| Branch   | What it is                                                                               |
| -------- | ---------------------------------------------------------------------------------------- |
| `master` | The default branch. A release (an even minor version, such as 7.2.0) is tagged here      |
| `next`   | The pre-release line. A pre-release (an odd minor version, such as 7.1.1) is tagged here |

The channel comes from the version, not the branch. The Marketplace accepts only
`major.minor.patch`, so, as VS Code recommends, an odd minor is a pre-release and an even minor a
release. When a pre-release line becomes a release, `next` is merged into `master` and the release
is tagged there.

Choose the base of a branch by what it changes:

- **A fix or feature for the open pre-release line** branches from `next` and targets `next`.
- **Repository-wide process and documentation** (this folder, `AGENTS.md`, `.github/` files other
  than workflows) branches from `master` and targets `master`: GitHub, Dependabot and AI agents read
  the default branch. It reaches `next` when `master` is next merged into it.
- **A workflow change** must reach both branches, because a release runs the workflow file on the
  commit it tags.

Name a branch in short kebab-case after what it changes: `fix-publish`, `dep-bumps-march2026`.
Delete it once its pull request is merged.

## Commits

```text
Imperative subject in plain English

Optional body: why the change was made, not a restatement of the diff.
```

For example: `Fix VSIX filename format in publish workflow`. Keep the `Co-Authored-By` trailer on
commits made with AI assistance.

## Pull requests

Every change to `master` or `next` goes through a pull request, including release fixes. Pull
requests are squash-merged, so each becomes one commit on its base:

- The pull request title becomes the commit subject, followed by its number (`(#123)`). Write the
  title as a commit subject: imperative, plain English, about what changes.
- The commit body lists the pull request's commits, so their messages and `Co-Authored-By` trailers
  are kept.
- Keep a mechanical change (formatting, a regenerated lockfile, a dependency bump) in a pull request
  of its own, so that the commits that change behaviour can be read alone.

Before merging, bring the branch up to date with its base and let the checks run again on the
result. Do not merge a change whose checks passed only before the update.

Use `.github/pull_request_template.md`. Say what was verified and how, and what was not.

## Hand-off

Before a pull request is opened, `npm run vscode:prepublish` and `npm test` pass locally. Report the
files changed and the exact commands run. Before switching branches, merging or deleting a branch,
check `git status` and keep any work in progress.
