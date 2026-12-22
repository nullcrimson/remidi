import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import type * as TypeScript from 'typescript';
import { describe, expect, it } from 'vitest';
import { HANDOFF_PAGES } from '../src/static-pages/pageHandoff';

const ts: typeof TypeScript = createRequire(import.meta.url)('typescript');

const HERE = dirname(fileURLToPath(import.meta.url));
const SITE = join(HERE, '..', '..', 'adapters', 'site');

function filesIn(folder: string, extension: string): { name: string; text: string }[] {
  const dir = join(SITE, folder);
  return readdirSync(dir)
    .filter((name) => name.endsWith(extension))
    .map((name) => ({ name, text: readFileSync(join(dir, name), 'utf8') }));
}

const TEMPLATES = filesIn('templates', '.html');
const SCRIPTS = filesIn('static', '.js');

function memberNames(type: TypeScript.TypeNode): string[] {
  if (ts.isTypeLiteralNode(type)) return type.members.flatMap((m) => (m.name === undefined ? [] : [m.name.getText()]));
  if (ts.isUnionTypeNode(type)) return type.types.flatMap(memberNames);
  return [];
}

/** The strings the property `name` of an event's type may hold. */
function valuesOf(type: TypeScript.TypeNode, name: string): string[] {
  if (!ts.isTypeLiteralNode(type)) return [];
  const property = type.members.filter(ts.isPropertySignature).find((m) => m.name.getText() === name);
  return [...(property?.type?.getText() ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

function eventTypes(): Map<string, TypeScript.TypeNode> {
  const path = join(HERE, '..', 'src', 'stats', 'umami.ts');
  const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true);
  const events = new Map<string, TypeScript.TypeNode>();
  source.forEachChild((node) => {
    if (!ts.isInterfaceDeclaration(node) || node.name.text !== 'StatEvents') return;
    for (const member of node.members) {
      if (!ts.isPropertySignature(member) || member.type === undefined) continue;
      events.set(member.name.getText().replace(/'/g, ''), member.type);
    }
  });
  return events;
}

const TYPES = eventTypes();
const EVENTS = new Map([...TYPES].map(([event, type]) => [event, memberNames(type)]));

/** The page kinds the site's generator prints for `{{ frame.kind }}`. */
function pageKinds(): string[] {
  const render = readFileSync(join(SITE, 'src', 'html', 'frame.rs'), 'utf8');
  const [, display] = render.split('fn kind(');
  return [...display.slice(0, display.indexOf('fn asks_tip')).matchAll(/=> "([^"]+)"/g)].map((m) => m[1]);
}

const markedTags = TEMPLATES.flatMap(({ name, text }) =>
  [...text.matchAll(/<[a-z][^<>]*?data-umami-event="([^"]+)"[^<>]*>/g)].map((m) => ({ name, event: m[1], tag: m[0] })),
);

const trackCalls = SCRIPTS.flatMap(({ name, text }) =>
  [...text.matchAll(/umami\??\.track\('([^']+)'(?:,\s*\{([^}]*)\})?\)/g)].map((m) => ({
    name,
    event: m[1],
    keys: [...(m[2] ?? '').matchAll(/(\w+)\s*:/g)].map((k) => k[1]),
  })),
);

describe('the events the static pages send', () => {
  it('reads the event map from its source', () => {
    expect(EVENTS.get('drum-map-downloaded')).toEqual(['engine', 'daw', 'page']);
  });

  it('finds links marked for Umami in the templates', () => {
    expect(markedTags.length).toBeGreaterThan(0);
  });

  it('finds the track calls of the static scripts', () => {
    expect(trackCalls.length).toBeGreaterThan(0);
  });

  it('marks links only with events of the map', () => {
    expect(markedTags.filter(({ event }) => !EVENTS.has(event)).map(({ name, event }) => `${name}: ${event}`)).toEqual([]);
  });

  it('gives a marked link only parameters of its event', () => {
    const wrong = markedTags.flatMap(({ name, event, tag }) =>
      [...tag.matchAll(/data-umami-event-([a-z]+)=/g)]
        .map((m) => m[1])
        .filter((key) => !EVENTS.get(event)?.includes(key))
        .map((key) => `${name}: ${event} has no ${key}`),
    );
    expect(wrong).toEqual([]);
  });

  it('tracks only events of the map from the static scripts', () => {
    expect(trackCalls.filter(({ event }) => !EVENTS.has(event)).map(({ name, event }) => `${name}: ${event}`)).toEqual([]);
  });

  it('counts the converter opened from every kind of page, as the header they share links to it', () => {
    expect(TEMPLATES.find(({ name }) => name === 'base.html')?.text).toContain('macros::converter_link(');
    expect(valuesOf(TYPES.get('converter-opened')!, 'page').sort()).toEqual(pageKinds().sort());
  });

  it('names every program a drum map is made for', () => {
    const daws = readFileSync(join(SITE, '..', 'daw', 'src', 'lib.rs'), 'utf8');
    const keys = [...daws.matchAll(/^\s*key: "([^"]+)"/gm)].map((m) => m[1]);
    expect(valuesOf(TYPES.get('drum-map-downloaded')!, 'daw').sort()).toEqual(keys.sort());
  });

  it('shows the handoff line only on pages page-shared knows', () => {
    const kinds = TEMPLATES
      .filter(({ text }) => text.includes('macros::phone_handoff('))
      .map(({ name }) => name.replace('.html', '').replaceAll('_', '-'));
    expect(kinds).not.toEqual([]);
    expect(kinds.filter((kind) => !pageKinds().includes(kind))).toEqual([]);
    expect(kinds.filter((kind) => !(HANDOFF_PAGES as readonly string[]).includes(kind))).toEqual([]);
  });

  it('sends only parameters of its event from the static scripts', () => {
    const wrong = trackCalls.flatMap(({ name, event, keys }) =>
      keys.filter((key) => !EVENTS.get(event)?.includes(key)).map((key) => `${name}: ${event} has no ${key}`),
    );
    expect(wrong).toEqual([]);
  });
});
