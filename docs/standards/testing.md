# Testing

## Stack

Tests use [Mocha](https://mochajs.org/) with its `tdd` interface (`suite`, `test`, `setup`) and
Node's `assert`. They all run inside a real VS Code Extension Host, started by
[`@vscode/test-electron`](https://www.npmjs.com/package/@vscode/test-electron):

1. `npm test` runs `pretest` first: it cleans `out/`, compiles every `*.test.ts` and
   `src/test/*.ts` with `src/tsconfig.tests.json`, and builds a test bundle with source maps
   (`npm run rollup-testing`).
2. `src/test/runTest.ts` downloads the VS Code version it names (the oldest the extension supports,
   `engines.vscode` in `package.json`) and opens `src/test/sample/` in it.
3. `src/test/index.ts` loads every compiled `*.test.js` into Mocha.

On Linux without a display, run `xvfb-run -a npm test`. A test that needs no VS Code API still runs
in the Extension Host; there is no separate unit-test runner.

## Where tests go

- Put a test beside the module it covers: `SassPathResolver.test.ts` next to `SassPathResolver.ts`.
- `src/extension.test.ts` covers activation and commands.
- `src/test/sample/` is the workspace the tests open. It holds the Sass files the compile tests
  use; the CSS they write there is ignored by git. A test that writes anything else writes to a
  temporary folder (`fs.mkdtempSync(path.join(os.tmpdir(), ...))`) and removes it afterwards, never
  to the folder the tests run from, which is the repository.

## What to test

Use the cheapest layer that proves the behaviour, and prioritise what would hurt a user most:

- **Output in the wrong place**: `savePath`, `savePathReplacementPairs`, `forceBaseDirectory` and
  multi-root workspaces.
- **The wrong set of files**: `includeItems`, `excludeList`, `partialsList` and partial detection,
  for both "compile all" and a single changed file.
- **A setting ignored or misread**: each setting's default and its documented values.
- **Compilation results**: the CSS and source maps written, errors and warnings reported.

Every bug fix gets a regression test. Assert on observable results rather than private
implementation details, and keep tests independent of each other and of the network.

## What CI runs

The workflows under `.github/workflows/` are the source of truth for what runs, on which systems and
when. A workflow's header comment should say what it does and why; keep it current when you change
the workflow. In every case a pull request runs the test suite and the production build
(`npm run vscode:prepublish`), and must pass them before it is merged.

## Before hand-off

```sh
npm ci
npm run vscode:prepublish
xvfb-run -a npm test   # or: npm test, where there is a display
```

If VS Code cannot be downloaded where you are working, say so in the pull request rather than
reporting the tests as passing.
