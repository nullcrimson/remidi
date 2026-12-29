/**
 * @file What the events carry is a contract with the counts already kept, so every value is
 * written out here and no type of the app is: renaming a word in the app cannot change what is sent.
 */
import type { Locale, RouteName, SectionKey } from '../generated/i18n';

type ErrorKind =
  | 'unknownEngine'
  | 'badOverrides'
  | 'badMissing'
  | 'badMidi'
  | 'noSuchPart'
  | 'badPreset'
  | 'internal'
  | 'wasmUnavailable'
  | 'needsParts';

type SourceVia = 'link' | 'restored' | 'picked' | 'suggested';

/** A share of the hits read. */
type ShareBucket = 'none' | 'under10' | 'under25' | 'under33' | 'under50' | 'over50';

/** One file, up to twenty, or more. */
type FileBand = 'one' | 'few' | 'many';

type PageAge = 'minute' | 'hour' | 'day' | 'older';

/** What each event carries, by name: the one list of what the app and the static pages send. */
export interface StatEvents {
  'converter-opened': { page: 'index' | 'engine' | 'pair' | 'drum-maps' | 'doc'; from?: string; to?: string };
  'maps-filtered': { page: 'index' | 'engine' | 'drum-maps' };
  'drum-map-downloaded': { engine: string; daw: 'reaper' | 'cubase' | 'studio-one' | 'ableton' | 'logic'; page: 'engine' | 'drum-maps' };
  'note-map-downloaded': { engine: string; page: 'engine' | 'drum-maps' };
  'rack-downloaded': { where: 'summary' | 'preset'; edited: boolean } | { where: 'pair' };
  'page-shared': { page: 'converter' | 'engine' | 'drum-maps' | 'pair'; how: 'share' | 'copy' | 'shown' };
  'language-offered': { to: Locale };
  'language-offer-answered': { to: Locale; answer: 'accepted' | 'dismissed' | 'ignored' };
  'engine-picked': { side: 'from' | 'to'; id: string; via: 'list' | 'filter' | 'favorite' };
  'engines-swapped': { where: 'button' | 'done' };
  'engine-starred': { id: string; on: boolean };
  'file-removed': { all: boolean };
  'setting-changed':
    | { setting: 'octave'; value: 'c1' | 'c2' }
    | { setting: 'channel'; value: 'auto' | 'all' | 'one' }
    | { setting: 'missing'; value: 'nearest' | 'drop' }
    | { setting: 'unrecognized'; value: 'remove' | 'keep' };
  'midi-added': { files: number; via: 'picker' | 'drop' | 'sample'; unreadable: number };
  /** A pick or drop brought files that are not taken, once for each kind; the extension itself is not sent. */
  'files-refused': {
    kind: 'guitar-pro' | 'archive' | 'audio' | 'daw-project' | 'no-extension' | 'nothing-dropped' | 'unreadable' | 'other';
    files: FileBand;
  };
  /** The page went away with a file added that no conversion followed. A page the browser brings back can send another. */
  'left-unconverted': { waiting: 'engines' | 'parts' | 'nothing' | 'running'; files: FileBand };
  /** Something went wrong and the visitor was not told, once a page for each `what`; `at` is a place in the app's own files. */
  'trouble-met': {
    what:
      | 'unhandled'
      | 'slow-load'
      | 'slow-convert'
      | 'worker-unavailable'
      | 'worker-died'
      | 'rack-failed'
      | 'session-unreadable'
      | 'session-unsaved'
      | 'edits-dropped'
      | 'presets-set-aside'
      | 'language-failed';
    at?: string;
  };
  'parts-asked': { parts: number };
  'parts-offer-taken': { parts: number };
  'sample-used': { converted: boolean };
  'preset-imported': { files: number; skipped: number; failed: number };
  converted: {
    from: string;
    to: string;
    pair: `${string}>${string}`;
    files: number;
    failed: number;
    damaged: number;
    channel: 'auto' | 'all' | 'one' | 'parts';
    /** The parts offered: their hits' share of all the files' hits, and how many of those the source knows, the visitor's edits applied. Absent without an offer. */
    aside?: ShareBucket;
    asideKnown?: 'none' | 'some' | 'all';
    offered: number;
    missing: 'nearest' | 'drop';
    edited: boolean;
    preset: boolean;
    dropped: number;
    approximated: number;
    unrecognized: number;
    unrecognizedNotes: string;
    droppedDrums: string;
    approximatedDrums: string;
    /** The engine the advice suggested: its id, empty for none, or `advice-failed`. */
    closer: string;
    /** The up to three other engines that read the most of the file, best first, by their maps without edits; empty for too few hits. Only when a tenth or more was missed and every file was converted. */
    closest?: string;
    missed: ShareBucket;
    lost: ShareBucket;
    via: SourceVia;
  };
  'convert-failed': { from: string; to: string; kind: ErrorKind };
  downloaded: { files: number; how: 'single' | 'file' | 'zip' };
  'editor-opened': {
    show: 'all' | 'changed' | 'issues';
    from: 'summary' | 'missing' | 'report' | 'done' | 'preset' | 'history';
  };
  'file-failed': { kind: ErrorKind; files: number };
  'convert-again': undefined;
  'report-opened': undefined;
  'report-fix-used': { fix: 'pick-target' | 'assign' | 'channel-hint' };
  'missing-dropped': { where: 'done' | 'report' };
  'done-wrong-source': undefined;
  'done-assign-unrecognized': undefined;
  'source-suggestion-used': { engine: string; where: 'engines' | 'done' };
  'source-reverted': undefined;
  'source-asked': { missed: ShareBucket; engine: string; via: SourceVia };
  'source-answered': { answer: 'switched' | 'picked' | 'anyway' | 'dismissed' };
  'mapping-reported': {
    from: string;
    to: string;
    missed: ShareBucket;
    lost: ShareBucket;
    closer: string;
    edited: boolean;
    /** Whether the conversion offered to convert another part too. */
    offered: boolean;
  };
  'editor-closed': {
    /** `left`: the page went away with the editor open. A page the browser brings back can send another. */
    how: 'done' | 'back' | 'history' | 'left';
    targets: number;
    sources: number;
    /** The drums whose target or source changed; absent when none did. */
    targetDrums?: string;
    sourceDrums?: string;
    /** How far three or more changes moved their notes: all by the same one or two octaves, all by another same distance, or not alike. */
    shift?: 'octave' | 'same' | 'mixed';
    keyboard: number;
    list: number;
    filtered: boolean;
    resets: number;
  };
  'editor-reset': undefined;
  'plan-failed': { kind: ErrorKind };
  'preset-saved': { how: 'new' | 'update'; stored: boolean; edits: number };
  'preset-loaded': undefined;
  'preset-managed': { action: 'rename' | 'duplicate' | 'export' | 'delete' };
  'presets-unsaved': undefined;
  'language-picked': { to: Locale; where: 'app' | 'page' };
  'section-opened': { section: SectionKey };
  'nav-used': { target: RouteName | SectionKey; where: 'header' | 'footer' };
  'contact-used': { link: 'issues' | 'email' };
  'tip-asked': { site: 'converter'; after: 'converted' | 'rack' } | { site: 'static'; after: 'drum-map' | 'note-map' | 'rack' };
  'tip-answered': { answer: '3' | '5' | '10' | 'other' | 'closed'; where: 'toast' | 'footer' | 'header'; site: 'converter' | 'static' };
  'load-failed': { kind: ErrorKind | 'locale'; detail: string };
  crashed: { error: string; thrown: string; components: string };
  'storage-cleared': undefined;
  'update-shown': { age: PageAge; failed: boolean; files: boolean };
  'update-reloaded': { age: PageAge; failed: boolean; files: boolean; noted: boolean };
  'update-dismissed': { how: 'button' | 'escape'; failed: boolean; files: boolean };
  'update-applied': { from: string | null; result: 'landed' | 'same' | 'other' } | { result: 'unreadable' };
  'update-check-failed': { why: 'network' | 'status' | 'format' };
}

/** Every event name. */
type StatEvent = keyof StatEvents;

/** The events only the static pages send. */
type StaticOnlyEvent = 'converter-opened' | 'maps-filtered' | 'drum-map-downloaded' | 'note-map-downloaded' | 'language-offered' | 'language-offer-answered';

/** The events the app sends through `track`. */
export type AppEvent = Exclude<StatEvent, StaticOnlyEvent>;

/** The arguments after an event's name: its properties, or none when it has none. */
export type StatArgs<E extends StatEvent> = StatEvents[E] extends undefined ? [] : [props: StatEvents[E]];

declare global {
  interface Window {
    umami?: { track: (event: string, props?: StatEvents[StatEvent]) => void };
  }
}

/** Umami's own object, once its script ran. */
function tracker(): Window['umami'] {
  try {
    return window.umami;
  } catch {
    return undefined;
  }
}

/** The events sent before Umami's script ran, in order. */
const early: (() => unknown)[] = [];

function sendEarly(): void {
  for (const count of early.splice(0)) {
    try {
      void Promise.resolve(count()).catch(() => undefined);
    } catch {
      // Counting must never stop what the visitor is doing.
    }
  }
}

/**
 * Counts `event` in Umami. One sent while the page still loads waits for Umami's script, until the
 * page's `load` at the latest; after that it does nothing when the script is absent, blocked or
 * off-domain. A script that throws is ignored.
 */
export function send<E extends StatEvent>(event: E, ...props: StatArgs<E>): void {
  early.push(() => tracker()?.track(event, ...props));
  if (tracker() || document.readyState === 'complete') sendEarly();
  else if (early.length === 1) window.addEventListener('load', sendEarly, { once: true });
}
