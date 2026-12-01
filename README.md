# Drumverter

Convert drum MIDI between sample-engine note layouts — GetGood Drums, EZdrummer,
Superior Drummer 3, Addictive Drums 2, General MIDI, Guitar Pro and 120+ other drum
engines (160 note layouts in all).

**Use it at [drumverter.com](https://drumverter.com).** It runs in your browser; files
are never uploaded.

![Drumverter converter](docs/screenshot.png)

- Three steps: add your `.mid` files (or try a sample groove), pick the FROM and TO
  engines, convert. Star an engine to keep it as a one-press favourite under its card.
- Every note goes through a shared drum vocabulary, so any engine converts to any other.
- A drum the target lacks is played on the nearest one it has (a China on a crash), or
  left out if you choose **Drop**; a rimshot or flam still falls back to a plain hit on
  the same drum. Toms and cymbals spread over the ones the target has, in order, so fills
  keep their pitches.
- The converter checks your file against the source you picked. If that engine doesn't
  know its notes, or finds no kick or snare in it, it names the engine that knows them
  best and asks before converting; a file already in the target's layout gets an offer to
  convert the other way.
- A note the source layout does not know is removed, or kept as it is if you choose
  **Keep as they are** (for files partly written for another kit).
- Once both engines are picked, a summary row says how many drums move; hover the dotted
  count to see what happens to every drum, **Edit individual notes →** to change any of
  them, or **↓ Ableton rack** to play live instead of converting (below). Each conversion
  comes with a report of approximated, dropped and unrecognized notes, with links to fix
  them in the note editor.
- Edits can be saved as presets, shown as chips under the engines: a click loads one, and
  its ⋯ menu renames, duplicates, exports (`.json`), downloads its Ableton rack or deletes
  it. Presets stay in your browser; drop an exported one on the page to use it elsewhere.
- **Ableton racks**: a MIDI Effect Rack (`.adg`) for Live 11 and 12 that you put in front of
  the target plugin, so the source's MIDI plays right with no file to convert. It comes
  from the summary row (with your note edits and settings), from a saved preset's menu, or
  ready-made with the defaults on each pair's page.
- **Drum maps**: every engine's note names for Reaper, Cubase, Studio One and Ableton Live,
  on [drumverter.com/drum-maps/](https://drumverter.com/drum-maps/) and each engine's page.
- Batch conversion, drum-channel selection, 11 languages, and a command-line tool for
  offline use. On a phone, one button sends the page on to your computer.

## Translations

Most of the texts in languages other than English were machine translated; a fix from a native
speaker is welcome as an issue or a pull request. [TRANSLATING.md](TRANSLATING.md) has the rules,
for translators and for developers.

## Workspace

| Path | What it is |
|---|---|
| `midiremap-core` | The engine's one entry for every caller: converting a file, the loss report, what a file plays, the preset file, Ableton racks and DAW drum maps; it re-exports the public names of the crates below |
| `midiremap-mapping` | One engine pair compiled: where every drum and every source note lands, with the all-pairs proofs |
| `midiremap-kit` | The drum side: canonical drums, fallback chains, tom and cymbal spreads, the engine maps |
| `midiremap-smf` | The MIDI side: reading and writing MIDI files, channels, a file's parts and what a selection picks |
| `midiremap-note` | A MIDI note number and its names |
| `midiremap-idx` | A 1-based position, shared by both sides |
| `midiremap-cli` | Offline `convert` / `list` command |
| `midiremap-wasm` | Browser bindings used by the app |
| `midiremap-site` | Static pages: per-engine note maps, pair tables, drum-map files and pair racks, FAQ and guide |
| `midiremap-testkit` | Test helpers that build and read small MIDI files |
| `midiremap-layers` | Test-only check that the site's modules use each other along its layer table |
| `xtask` | `cargo xtask gate`: every check of the repo in one run |
| `app/` | Vite + React + TypeScript converter UI |
| `engines/*.toml` | One note map per engine, embedded at build time |
| `locales/` | The locale list, and per language the Fluent messages the app shows (`app.ftl`, read by the site too), the ones only the site reads (`site.ftl`) and a documents file |
| `content/` | The site structure and the tip links, shared by the app and the site |
| `TRANSLATING.md` | The rules for translating the `locales/` messages and for adding one |

[ARCHITECTURE.md](ARCHITECTURE.md) explains the design; [app/README.md](app/README.md)
covers the UI.

## Build and test

Requirements: rustup (it installs the Rust version pinned in `rust-toolchain.toml`,
wasm target included), the nightly named in `nightly-toolchain` for `rustfmt`, Node 22.18+
(`.nvmrc`), and `wasm-bindgen-cli` at the version in `Cargo.lock`.

```bash
cargo +"$(cat nightly-toolchain)" fmt --all
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace           # the gate runs both per configuration: see xtask/src/step.rs

cd app
npm ci
npm run dev          # builds the wasm module, then starts Vite
npm run lint
npm test
npm run build:site   # app + static pages into app/dist
npx playwright install chromium   # once
npm run e2e          # browser tests of every user story against app/dist, desktop and phone
npm run size         # size budgets for app/dist/assets
npm run screenshot   # rewrites docs/screenshot.png from app/dist (not part of e2e or the gate)

cd ..
cargo xtask gate                 # every check in one run; logs and timings.json in target/gate/
cargo xtask gate --fresh         # every check run again, even those that passed with nothing they read changed
cargo xtask gate rust            # or one group (rust, app, dist) or single steps (fmt, vitest, build-site, ...)
cargo xtask gate --quick         # local fast check: changed unit tests, changed browser test files (desktop), no size budgets
```

Every push to `master` and every pull request runs the same `cargo xtask gate` checks in CI;
a push deploys only when all pass. A separate workflow audits dependencies, and a daily job
fuzzes the converter (see ARCHITECTURE.md).

## Command line

```bash
cargo run -p midiremap-cli -- list
cargo run -p midiremap-cli -- convert in.mid ggd_invasion ezdrummer out.mid \
    [--channel auto|all|1-16 | --parts 1:10,2:1] [--missing nearest|drop] [--unrecognized remove|keep] \
    [--preset my-kit-drumverter.json] [--user-map map.json]
```

`--preset` applies the note edits of a preset exported from the app (⋯ → Export), whose
engines must be the ones named; `--user-map` adds your own engine map (JSON), also for `list`;
`--unrecognized keep` writes notes the source layout does not know out unchanged instead of
removing them. `--channel auto` (the default) converts channel 10; a file with no notes on
channel 10 converts its one part with notes, and with several it writes nothing, lists them
and exits with 4: pick the drum parts with `--parts track:channel,…`, both counted from 1.
Other channels of a track with channel-10 drums are left as they are and printed with the
`--parts` value that converts them too. The
loss report is printed to stderr as JSON (`unmappedSource`, `fallbackUsed`, `dropped`,
`untouched`, `converted`, `merged`, `read`, `lost`; each `unmappedSource` entry gives its `hits` and `fate`, each `fallbackUsed` entry names the `standIn` drum, its `note` and the `count`); the exit code is 0 whenever the file was written whole and 3 when the
input was damaged (what could be read is converted), so read the report to see what was lost.

## Adding an engine

Drop a `.toml` note map into `engines/` (see any existing file for the format) and run
the tests; the catalog tests check it, and it ships with the next build. A new engine moves
the source-advice golden (`midiremap-core/tests/golden/suggestions.txt`): review its diff and
accept it with `UPDATE_EXPECT=1 cargo test -p midiremap-core --test suggestions`. An engine
whose file declares a `hub` is a hub of the site and ranks first among equal fits.

## Licence

[MIT](LICENSE). Engine and product names are trademarks of their respective owners;
Drumverter is not affiliated with them.
