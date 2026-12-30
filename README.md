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
- **Drum maps**: every engine's note names for Reaper, Cubase, Studio One, Ableton Live and
  Logic Pro, and as a printable PDF, on
  [drumverter.com/drum-maps/](https://drumverter.com/drum-maps/) and each engine's page.
- Batch conversion, drum-channel selection, 11 languages, and a command-line tool for
  offline use. On a phone, one button sends the page on to your computer.

## Translations

Most of the texts in languages other than English were machine translated; a fix from a native
speaker is welcome as an issue or a pull request. [TRANSLATING.md](TRANSLATING.md) has the rules,
for translators and for developers.

## Workspace

| Path | What it is |
|---|---|
| `crates/` | The application, which names no program, browser or page: |
| `crates/note` | a MIDI note number and its names |
| `crates/kit` | the drums, their stand-ins, and the engines that play them |
| `crates/mapping` | where every drum and note of one engine lands on another, with the all-pairs proofs |
| `crates/convert` | a drum MIDI file read, asked about and converted, with the loss report and the preset file |
| `adapters/` | What is around it: |
| `adapters/daw` | an engine or a mapping as a file for Reaper, Cubase, Studio One, Ableton Live or Logic Pro |
| `adapters/cli` | the offline `convert` / `list` command |
| `adapters/wasm` | the browser bindings the app uses |
| `adapters/site` | the static pages: per-engine note maps, pair tables, drum-map files and pair racks, FAQ and guide |
| `dev/testkit` | test helpers that build and read small MIDI files |
| `xtask` | `cargo xtask gate`: every check of the repo in one run |
| `app/` | Vite + React + TypeScript converter UI |
| `engines/*.toml` | One note map per engine, embedded at build time |
| `locales/` | The locale list, and per language the Fluent messages the app shows (`app.ftl`, read by the site too), the ones only the site reads (`site.ftl`) and a documents file |
| `content/` | The site structure and the tip links, shared by the app and the site |
| `TRANSLATING.md` | The rules for translating the `locales/` messages and for adding one |

[docs/layers.md](docs/layers.md) says what may use what and the rules the code cannot show;
[app/README.md](app/README.md) covers working on the app.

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
cargo xtask gate rust            # or one group (rust, app, dist) or single steps (fmt, vitest, build-site, ...)
cargo xtask gate --quick         # local fast check: changed unit tests, changed browser test files (desktop), no size budgets
```

Every push to `master` and every pull request runs the same `cargo xtask gate` checks in CI;
a push deploys only when all pass. A separate workflow audits dependencies, and a daily job
fuzzes the converter.

## Command line

```bash
cargo run -p midiremap-cli -- list
cargo run -p midiremap-cli -- convert in.mid ggd_invasion ezdrummer out.mid \
    [--channel auto|all|1-16 | --parts 1:10,2:1] [--missing nearest|drop] [--unrecognized remove|keep] \
    [--preset my-kit-drumverter.json] [--user-map map.json] [--force]
```

An existing `out.mid` is replaced only with `--force`, and the input never.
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

Drop a `.toml` note map into `engines/` and run the tests; the catalog tests check it, and it ships
with the next build. A user map is the same in JSON.

```toml
id         = "ggd_invasion"                           # never reused or renamed
name       = "GGD Invasion (Default Mapping 'Invasion')"
short_name = "GetGood Drums Invasion"                 # optional: the name shown
vendor     = "GetGood Drums"                          # optional in a user map
notes = [
  { note = 24, canon = "kick.main",  primary = true },
  { note = 25, canon = "kick.main" },                 # read as a kick, never written
  { note = 26, canon = "snare1.hit", primary = true },
]
```

- `note` is a MIDI note, 0 to 127, and `canon` a drum's key, as the other files
  use them. Several notes may be one drum; at most one is `primary`, the note
  written for it, and with none it is the first listed.
- `aliases` lists former ids, which still resolve to this engine.
- `variant = { of = "ggd_invasion" }` makes the map another mapping of that engine, named after it.
- `hub = { standing = "standard" | "major", column = "SD3", order = 4 }` makes the engine a hub of the
  site: it gets a page to and from every other hub, and ranks first among equal source suggestions.

A new or changed engine moves recorded files of `convert`, `mapping` and the site: run
`UPDATE_EXPECT=1 cargo test --workspace` and review their diff. A new id is also added by hand to
`crates/kit/tests/golden/engine_ids.txt`.

## Licence

[MIT](LICENSE). Engine and product names are trademarks of their respective owners;
Drumverter is not affiliated with them.
