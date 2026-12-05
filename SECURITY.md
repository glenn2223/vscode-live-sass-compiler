# Security policy

## Supported versions

Fixes are released in a new 7.x version, on the Marketplace and Open VSX; older versions are not
patched. Version 6 is no longer maintained: a fix for a serious vulnerability may still be released
for it, at the maintainer's discretion.

| Version                                    | Supported                        |
| ------------------------------------------ | -------------------------------- |
| 7.x: the latest release or the pre-release | Yes                              |
| 6.x                                        | Serious vulnerabilities, at most |
| 5.x and older                              | No                               |

## Report a vulnerability

Do not open a public issue for a suspected vulnerability. Report it privately through
[GitHub private vulnerability reporting](https://github.com/glenn2223/vscode-live-sass-compiler/security/advisories/new),
and include:

- the extension version (and whether it is a pre-release), the VS Code version and the platform;
- steps to reproduce, with the relevant settings and a minimal Sass file where possible;
- what an attacker could achieve; and
- any mitigation you have found.

Leave out real credentials and private paths; use redacted examples. Reports are acknowledged as
soon as practical. A fix and its disclosure are coordinated with the reporter, and a security
advisory is published when users need to act.

## What the extension trusts

Live Sass Compiler reads the Sass files of the workspace you open and writes CSS (and source maps)
where that workspace's settings say. It is meant to be safe until you trust a workspace, and to do
only what its settings ask once you do.

- **Restricted Mode.** `package.json` declares no support for untrusted workspaces, so VS Code does
  not run the extension in a workspace you have not trusted.
- **Compiling.** Sass is compiled by Dart Sass: the native compiler from `sass-embedded`, shipped in
  each platform's VSIX and run as a child process the extension talks to over its standard input and
  output, or, in the universal VSIX for platforms with no native compiler, the pure JavaScript
  `sass` package in the extension's own process. The extension builds no command from a setting or
  a file.
- **Files read.** The files a compile reads are those Sass reads: the file being compiled and what
  it imports, including through `pkg:` URLs, `~/` and `pathAliases`, which can name files outside the
  workspace folder.
- **Files written.** CSS and source maps are written where `formats[].savePath`,
  `savePathReplacementPairs`, `forceBaseDirectory` and the related settings say. Those settings can
  name a folder outside the workspace (`~/../css/` is a documented example), and an existing file
  there is overwritten.
- **Network.** The extension makes no network requests. Its messages link to this repository's
  issues and releases, and open only when you choose them.

## What it does not defend against

- **A workspace you trust.** Its `.vscode/settings.json` decides which files are compiled and where
  output is written, and with `watchOnLaunch` and `compileOnWatch` that happens as soon as it opens.
  Trust only workspaces whose settings you are willing to have act on your files.
- **Sass that is hostile to the compiler**, such as a stylesheet built to take a long time or a lot
  of memory to compile. Dart Sass is responsible for its own limits.
- **A machine that is already compromised**, or another extension with the same access.

## The extension itself

- The bundle (`out/extension.js`) is built by Rollup from `src/` and its shipped dependencies:
  `sass-embedded`, `postcss`, `autoprefixer` and `picomatch`. A platform's VSIX also holds that
  platform's native compiler, and the universal VSIX the `sass` package. A VSIX holds the bundle,
  the compiler, the README, changelog, licence, `docs/settings.md`,
  `docs/faqs.md` and the icon: no source, test or credential.
- A publishing credential is never stored in the repository. Releases are published only by
  `.github/workflows/publish.yml`, when a GitHub release is published, on the version and commit the
  release names.
- Dependabot security updates are on, and GitHub's CodeQL analysis runs on the default branch.
