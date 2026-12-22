import type { Canon, Note } from '../engine/midiremap';
import type { EditEvent, SetupEvent } from '../setup/setup';

/** The picker open on a drum's target note; `defaultNote` is the note the core plays it on without an edit. */
export interface TgtPick {
  kind: 'tgt';
  canon: Canon;
  octIndex: number;
  defaultNote: Note | null;
}

/** The picker open on a drum's source note; `prevNote` is the note it is read from now. */
export interface SrcPick {
  kind: 'src';
  canon: Canon;
  octIndex: number;
  prevNote: Note | null;
}

export type Pick = TgtPick | SrcPick;

/** A source note the last pick took over from another drum. */
export interface Notice {
  kind: 'notice';
  canon: Canon;
  note: Note;
  from: string;
}

/** What the editor shows over its rows: an open picker, or the notice a pick left behind. */
export type Overlay = Pick | Notice;

/** A change to the overlay alone. */
export type OverlayEvent = { type: 'show'; overlay: Overlay } | { type: 'closePick' };

/** A change the note editor makes: of the note edits, or of what it shows over its rows. */
export type EditorEvent = { of: 'setup'; event: EditEvent } | { of: 'overlay'; event: OverlayEvent };

/** The picker among the overlays, if that is what is showing. */
export function pickOf(overlay: Overlay | null): Pick | null {
  return overlay === null || overlay.kind === 'notice' ? null : overlay;
}

/** `overlay` after a change to itself. */
export function overlayStep(overlay: Overlay | null, event: OverlayEvent): Overlay | null {
  switch (event.type) {
    case 'show':
      return event.overlay;
    case 'closePick':
      return pickOf(overlay) === null ? overlay : null;
  }
}

/** What stays of `overlay` after a change to the setup: assigning a note keeps an open picker, another edit or pair closes it. */
export function overlayAfter(overlay: Overlay | null, event: SetupEvent): Overlay | null {
  switch (event.type) {
    case 'chooseSrc':
    case 'chooseTgt':
    case 'swap':
    case 'preselect':
    case 'loadMapping':
    case 'setTarget':
    case 'setSource':
    case 'resetDrum':
    case 'resetEdits':
    case 'restoreEdits':
      return null;
    case 'assign':
    case 'unassign':
      return pickOf(overlay);
    case 'setChannel':
    case 'setMissing':
    case 'setUnrecognized':
    case 'sourceFromLink':
    case 'setPreset':
      return overlay;
  }
}
