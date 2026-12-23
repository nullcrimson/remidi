# Translating Drumverter

Most of the texts in languages other than English were machine translated, so a native speaker's
fix or approval helps most. Open an issue or a pull request on GitHub with the text and its
correction. The texts are in `locales/<code>/`: `app.ftl` (the converter, read by the site too),
`site.ftl` (the site only) and `docs.json` (the guide and the FAQ).

## For translators

- **Variables stay as they are.** `{ $count }`, `{ $name }` and the other `{ $… }` parts are filled
  in by the app. Keep them exactly, in whatever place your sentence needs them. The site build
  refuses a translation that drops or renames one.
- **Plurals and other choices are written out in Fluent.** A message that depends on a number looks
  like this, and you translate each line between the braces:

  ```
  { $count ->
      [one] { $count } file
     *[other] { $count } files
  }
  ```

  Use the plural forms of your language: `[one]` and `*[other]` in most languages, plus `[few]` and
  `[many]` in Russian and Polish; Japanese, Chinese and Korean need only `*[other]`. Variants such as
  `[0]` (exactly zero) or `[source]` and `[target]` stay as they are. Keep the `*` in front of the last
  variant: it marks the default, and a message without one is refused.
- **A text that starts with `.`, `[` or `*`** must start with `{ "." }`, `{ "[" }` or `{ "*" }`
  instead, for example `{ "." }mid-Dateien hier ablegen`. Typed without it, the file does not parse
  (`Expected token: "="`).
- **Names stay in English:** drum names, engine and product names (EZdrummer, Superior Drummer 3,
  Ableton Live …), "MIDI", "Drumverter", note names such as `C1`, file extensions, and the menu names
  of DAWs. The terms and tone of each language are in [locales/GLOSSARY.md](locales/GLOSSARY.md) and
  `locales/<code>/GLOSSARY.md` (for example [German](locales/de/GLOSSARY.md)).
- **Do not empty a translation** to mark it as wrong: that deletes the message and breaks the build.
  Suggest a better text instead.

## For developers

- `locales/locales.json` lists the languages in menu order: code, address prefix, language tag, own name,
  whether the system's fonts draw it, and `reviewed`: while that is false, the language's conversion pages
  stay out of search.
- A message lives in `app.ftl` or `site.ftl`, whichever English puts it in. The app bundles `app.ftl`, so a text
  only the generated pages show belongs in `site.ftl`.
- `docs.json` holds every section in every language, with English's block kinds and links.
- The types and identifiers both sides use are generated from these files and never committed: `npm run gen:i18n`
  in `app/`, and `adapters/site/build.rs`.
- A new or changed English message goes into all 11 locales in the same commit, machine translated
  as before; the site and the app refuse a locale that lacks a message. Run `npm run fmt:ftl` in
  `app/` afterwards: it puts the `.ftl` files in their canonical layout, which
  `app/test/ftlCanonical.test.ts` checks.
- A translation that rightly equals the English text needs its id in
  `locales/<code>/same-as-english.txt` (checked by `app/test/untranslated.test.ts`).
