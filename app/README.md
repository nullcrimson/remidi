# midiremap — web app

The converter: a React app that runs in the browser alone, over the wasm module of `adapters/wasm`. Its folders
and what each may import are in [docs/layers.md](../docs/layers.md) and `eslint.imports.ts`.

## Prerequisites

- Node 22.18+ (the size and IndexNow scripts are TypeScript run by Node; CI uses the version in the root `.nvmrc`)
- Rust: rustup installs the version pinned in the root `rust-toolchain.toml`, wasm target
  included
- `wasm-bindgen-cli` at the `wasm-bindgen` version in the root `Cargo.lock` (0.2.126 today):
  `cargo install wasm-bindgen-cli --version 0.2.126`

## Develop

```bash
cd app
npm install
npm run dev      # runs gen:i18n and build:wasm first, then Vite dev server
```

Open the printed `http://localhost:5173` URL.

## Build

```bash
npm run build    # gen:i18n, build:wasm, tsc --noEmit, vite build -> app/dist
```

Deploy the static contents of `app/dist/` to any static host.

## Test

```bash
npm run test     # Vitest; needs npm run build:wasm once, since one test loads the real module
npm run e2e      # Playwright against vite preview of dist; run npm run build:site first
npm run size     # the size budgets of dist
npm run screenshot  # rewrites ../docs/screenshot.png from dist
cargo xtask gate app  # the app's checks as CI runs them; the root README has the other groups
```

Outside CI the unit tests use half the machine's cores and the browser tests a quarter: with every
core, single tests ran past their time limits. The gate runs them one after the other and gives them more.

`build:wasm` skips wasm-bindgen and wasm-opt when the compiled module, the tool versions and
the script are unchanged (`src/wasm/.stamp`). `build:site` runs the site generator as a
debug build.

`npm run gen:i18n` writes `src/generated/` (message, locale and section types, and
`lang.css`) from `../locales/` and `../content/structure.json`. It runs before `dev`,
`build`, `test`, `lint` and `typecheck`; run it by hand after editing a `.ftl` file while
the dev server is up. The folder is not committed.

`npm run build` also writes `dist/site.json` (the stylesheet, the content security policy, the
analytics scripts and the static pages' script, `src/static-pages/entry.ts`, built as a second
entry beside `index.html`); the site generator reads it, so run the app build before the
generator. Beside it, `dist/version.json` names the build by its entry script's address
(`browser/build.ts`): an open converter tab compares it with its own script to learn that a
newer build is out.

Each non-English locale's messages and documents build into lazy `assets/locale-*.js`
chunks (`locale-<code>-messages-*.js`, `locale-<code>-docs-*.js`) that English visitors never load. After `npm run build:site`, `/pl/` serves the
Polish converter in `vite preview`; the dev server serves the app at `/pl/` too, and the
note-map and document pages from the last `npm run build:site` in `dist/`.

## Tests

- `test/` mirrors `src/`, with shared helpers at its top. A test in `*.test.tsx` or `*.dom.test.ts` gets a page from
  happy-dom; every other `*.test.ts` runs in plain Node, which starts faster, and fails there on a missing
  `document` or `window`.
- `test/stubs/wasm.ts` stands in for the wasm module in every test. Each export is a mock typed as the real one
  and reset before each test, so a test changes an answer with `vi.mocked(stub.plan).mockReturnValue(...)` and cannot
  return what the module could not. `test/wasm.contract.test.ts` holds the stand-in to the real module.
- `App.stats.*` check the events through `fakeUmami()`; `siteEvents.test.ts` holds the events the templates and
  scripts name to the event list.
- `e2e/` holds the browser tests, on a desktop and a phone, over the real module with downloaded files read back.
  `e2e/fixtures.ts` fails any test whose page logs an error or reaches another origin. `e2e/layout.spec.ts` walks every
  language, and one lengthened stand-in, for sideways scrolling and cut text.
- `npx playwright test <spec> --trace on` records a trace; outside CI none is kept, since tracing every test cost
  a third of the run.

## Keyboard

- Each engine card is one Tab stop; Enter opens its picker with the filter focused: type to
  filter, ↑/↓ (PgUp/PgDn) to move, Enter to pick, Ctrl/⌘+Enter to add or remove a favourite,
  Escape to close. Focus goes back to the card.
- Focus follows the task: after adding files it moves to the next missing step, after
  converting to the result, and back to where you were after leaving the editor or a menu.
