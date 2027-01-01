# Fork notes

`huaxel/pi-tidy-tools` is a maintenance fork of
[mikeyobrien/pi-tidy-tools](https://github.com/mikeyobrien/pi-tidy-tools) (MIT,
base commit `b253d15`, 2026-10-13). Its purpose is to keep the suite running on
current Pi and Node releases and to finish the diff work the packages already
promised.

Install or update it with:

```sh
pi install git:github.com/huaxel/pi-tidy-tools
pi update git:github.com/huaxel/pi-tidy-tools
```

## Upstream pull requests carried here

The upstream repository has open PRs that fix real defects but are unmerged:

| PR   | Effect                                                                                       | Where                                                      |
| ---- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| #104 | the wrapped `bash` tool honors `shellPath` and `shellCommandPrefix`, including project trust | `packages/pi-tidy-tools/index.ts`                          |
| #109 | one host-safe renderer bridge (Pi and omp argument shapes) shared by every package           | `packages/pi-tidy-core/render-bridge.ts` + vendored copies |
| #108 | tarball audit of imports, manifests, and bundled core across workspaces                      | `scripts/pack-audit.mjs`                                   |

## Changes made in this fork

1. **`/diff` covers the request it belongs to.** A request runs several turns
   (model call, tools, next model call). Collecting only the final turn meant
   `/diff` usually reported "No file changes recorded" right after a request
   that edited files. Edits now accumulate across the request and clear when the
   next one starts.
2. **Full diff rendering for expanded changes.** `ctrl+o` expansion of `edit`
   and `write`, and every `/diff` recap, render the diff renderer vendored from
   `@zhcsyncer/pi-tool-display-intent` v0.10.2: stat header, split or unified
   layout chosen by width, line-number gutters, row tints with inline emphasis,
   syntax highlighting, word wrap. Attribution and license are in
   `packages/pi-tidy-tools/vendor/pi-tool-display-intent/`.
3. **Storage gates accept newer SQLite.** `pi-tidy-bots` compared the engine
   string exactly, so a host whose Node or Python bundles a newer SQLite failed
   with `unsupported_sqlite`. The gateway journal, plugin store, and Python SDK
   now compare dotted versions with 3.53.4 as the certified floor; older or
   unparseable engines still fail closed, and the WAL/`synchronous` rejections
   name the pragma they refused.
4. **The RPC stub accepts and streams in one instant.** A real child accepts a
   prompt when its turn starts. The stub acked on receipt and started the turn
   on a timer, so queued-delivery behavior was racy; a hold directory now keeps
   an active turn live until released.
5. **`prepare` tolerates a missing husky.** Pi installs git sources with
   `--omit=dev`, so `husky` is absent and its `prepare` hook exited 127, failing
   the whole install. Hooks still install for anyone with dev dependencies.

## Working on the packages

```sh
npm ci
npm run check           # bundle + tsc across workspaces
npm test                # full gate; the pre-commit hook runs this
```

`packages/pi-tidy-bots` needs a real interpreter for its Python plugin tests:

```sh
TIDY_TEST_PYTHON="$(command -v python3)" npm test
```

Plugin hosts spawn with `PATH=/usr/bin:/bin` by design, so the interpreter
found there (macOS ships Python 3.9) fails the SDK's `>= 3.11` gate. Point
`TIDY_TEST_PYTHON` at a 3.11+ interpreter with SQLite 3.53.4 or newer.

A few bots integration tests use hard 30 second timers (packed artifact
extraction, process ownership). They can fail on a machine that is already
saturated; re-run them on a quiet host rather than widening the timers.

## Updating the vendored diff renderer

```sh
TMP=$(mktemp -d) && cd "$TMP" && npm pack @zhcsyncer/pi-tool-display-intent@<version>
tar -xzf *.tgz
# copy the renderer subset plus its license
cp package/src/{diff-renderer,diff-presentation,ansi-utils,line-width-safety,render-utils,write-display-utils,display-budget,types}.ts \
  <fork>/packages/pi-tidy-tools/vendor/pi-tool-display-intent/
cp package/LICENSE <fork>/packages/pi-tidy-tools/vendor/pi-tool-display-intent/
```

Then update `NOTICE.md` with the new version, run the checks, and confirm the
expanded-edit and recap tests still describe the rendered rows.

## Scope

The packages restyle Pi's built-in tools. Execution, schemas beyond the injected
`reasoning` field, and session records behave as upstream documents them, except
where the notes above say otherwise.
