# Layers

What the parts are, which may use which, and the rules the code cannot show. What a module does is
in its own rustdoc or doc comment.

## Hub and spoke

Engines do not translate to each other. A note of the source engine is read as a drum of one shared
vocabulary (`Canon`), and the drum is written as a note of the target engine, so `N` engines need `N`
note tables and not `N²`.

```
source .mid ──▶ drum ──▶ target .mid
        source's table  target's table
```

A drum the target lacks walks a chain of stand-ins: first another stroke of the same drum, then a
neighbouring drum. How far it may walk is the *missing drums* setting. A drum with no stand-in is
dropped, a note the source's table does not know is removed or kept (the *unrecognized notes*
setting), and the loss report says all of it.

## Rust

| Layer | Crate | Concept |
|---|---|---|
| basis | `crates/note` | a MIDI note number and its names |
| domain | `crates/kit` | the drums, their stand-ins, how one kit's toms and cymbals spread over another's, and the engines |
| domain | `crates/mapping` | one engine pair: where every note and drum lands |
| application | `crates/convert` | a MIDI file read, asked about and converted; the preset file; the sample groove |
| adapter | `adapters/daw` | an engine or a mapping as a file of Reaper, Cubase, Studio One, Ableton Live or Logic Pro |
| shell | `adapters/cli` | the command line |
| shell | `adapters/wasm` | the browser bindings, whose types the app's are generated from |
| shell | `adapters/site` | the static pages and every file they offer |
| dev | `dev/testkit` | small MIDI files and engines for tests |
| dev | `xtask` | the gate |

A crate uses its own layer or one further in. Cargo holds the edges between crates, and
`xtask/src/application_line.rs` holds which may exist: nothing in `crates/` depends on a crate
outside it, or on an external one that is not in that test's list. `kit` and `mapping` never name a
MIDI file, and `midly` belongs to `convert`. The order of the modules inside a crate is in its `lib.rs`
or `mod.rs` and is held by review. No crate re-exports another's items.

`engines/*.toml` is the engines' data: `kit`'s build script checks it and embeds it.

Features: `ts` adds the TypeScript types and only `adapters/wasm` turns it on; `testing` adds test
helpers and only dev-dependencies turn it on.

## App

`app/src`, innermost first. The tables in `app/eslint.imports.ts` hold which folder may import which.

| Folder | Concept |
|---|---|
| `engine` | the wasm module and the words over its values; the only folder that loads it |
| `setup` | what is being converted: the engines chosen, edits, settings, files |
| `browser` | storage, downloads, sharing, the page's build and the watch for a newer one |
| `stats` | the events and the one sender |
| `locale` | the messages and documents of the page's language |
| `ui` | controls that know no feature |
| `site` | the page around the converter: header, footer, dialogs |
| `tip` | the tip ask |
| `engine-picker`, `presets`, `report`, `editor` | one feature each |
| `convert` | the converter screen, over all of them, in parts with an order of their own |
| `static-pages` | the script of the generated pages, built as a second entry |

`engine` and `setup` are the application: values and pure functions, which name no React and nothing
of the browser. The linter refuses both.

## One text, one owner

- `locales/<code>/app.ftl` is what the converter shows, `site.ftl` what only the generated pages show,
  `docs.json` the guide, the FAQ and the legal texts. [TRANSLATING.md](../TRANSLATING.md) has the rules.
- `content/structure.json` holds the sections, the addresses and the menus, `content/tip.json` the tip
  links. The app and the site both read them.
- The app's build writes `dist/site.json` (the stylesheet, the content security policy, the analytics
  scripts, the pages' script). The site generator reads it, so the app is built first.

## Rules the code does not show

- **Nothing leaves the browser.** A file is converted on the visitor's machine. The only other origins
  are two cookieless counters, Cloudflare and Umami; the content security policy names them and the browser
  tests fail on any other.
- **The events are anonymous and closed.** `StatEvents` lists each with its exact properties: event
  names, engine ids, drums by their key, language codes, error kinds, counts and values from closed
  sets. The texts from outside a closed set, why a load failed, where the app crashed and
  the place in its own files an error came from, come from the program. Of what a file holds, only this is sent: the numbers of the notes its source does not
  know, since nothing else finds a gap in a map. File names, any other contents, preset names and
  typed text are never sent.
- **Stored data and exported files outlive a release.** A key, a stored shape or a preset's field is
  read as any earlier version wrote it, and what cannot be read is set aside, not deleted.
- **An engine id and a drum's key are never reused or renamed.** A renamed engine keeps its old id in
  `aliases`.
- **An address stays.** The recorded addresses are a golden file. `/` never redirects: on it the app
  swaps in the visitor's language and rewrites the address in place.
- **A page keeps its date until it changes.** The deploy hashes each page against the live site, gives a
  new date only to those that differ and submits only those to search engines. A change of one byte
  in a shared template redates every page.
- **A file is the same bytes on every build.** Nothing generated carries a time or a random id.
- **The page's look has one source.** The app and the generated pages share one stylesheet, and Tailwind
  scans every file under `app/` and the site's templates for class names, comments and Markdown included.
