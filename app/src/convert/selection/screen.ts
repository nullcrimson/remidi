import type { Assigning } from '../../editor/assigning';
import type { EditFilter } from '../../editor/editFilter';
import { overlayAfter, overlayStep, type EditorEvent, type Overlay } from '../../editor/overlay';
import { pairOf, samePair, type EnginePair } from '../../engine/enginePair';
import type { OctaveBase, Overrides } from '../../engine/midiremap';
import { step as setupStep, type Setup, type SetupEvent } from '../../setup/setup';
import { sourceOf } from '../../setup/source';
import type { Session } from './session';

/**
 * The view on show: the converter, or the note editor with the pair it edits, the filter and
 * source notes it opens on, and the edits it opened with. The editor is only ever on show with both engines chosen.
 */
type View
  = | { kind: 'convert' }
    | { kind: 'edit'; pair: EnginePair; show: EditFilter; assigning: Assigning | null; opening: Overrides };

const CONVERT: View = { kind: 'convert' };

/** The converter's screen: what is being converted, how notes are named, the view on show, and what the note editor shows over its rows. */
export interface Screen {
  setup: Setup;
  oct: OctaveBase;
  view: View;
  overlay: Overlay | null;
}

type ViewEvent
  = | { type: 'setOct'; oct: OctaveBase }
    | { type: 'openEditor'; show: EditFilter; assigning: Assigning | null }
    | { type: 'closeEditor' };

type ScreenEvent = { of: 'setup'; event: SetupEvent } | { of: 'view'; event: ViewEvent } | EditorEvent;

/** The screen a restored session starts on; its edits wait for the vocabulary that checks them. */
export function screenOf({ src, tgt, oct, channel, missing, unrecognized, presetId }: Session): Screen {
  const setup: Setup = { src: sourceOf(src, 'restored'), tgt, channel, missing, unrecognized, presetId, edits: {}, srcEdits: {} };
  return { setup, oct, view: CONVERT, overlay: null };
}

/** The pair `setup` converts between, once both engines are chosen. */
const pairIn = ({ src, tgt }: Setup): EnginePair | null => pairOf(src?.id ?? null, tgt);

/** The view after a change to the setup: a restored pair shows the converter, and a note editor on show follows its engines, or closes when one is no longer chosen. */
function viewAfter(view: View, setup: Setup, event: SetupEvent): View {
  if (view.kind === 'convert' || event.type === 'loadMapping') return CONVERT;
  const pair = pairIn(setup);
  if (pair === null) return CONVERT;
  return samePair(pair, view.pair) ? view : { ...view, pair };
}

function viewStep(screen: Screen, event: ViewEvent): Screen {
  switch (event.type) {
    case 'setOct':
      return { ...screen, oct: event.oct };
    case 'openEditor': {
      const { edits, srcEdits } = screen.setup;
      const pair = pairIn(screen.setup);
      if (pair === null) return screen;
      return { ...screen, view: { kind: 'edit', pair, show: event.show, assigning: event.assigning, opening: { edits, srcEdits } } };
    }
    case 'closeEditor':
      return { ...screen, view: CONVERT };
  }
}

/** The screen after a change. Closing the editor leaves its overlay, so the browser's Forward shows it again. */
export function step(screen: Screen, { of, event }: ScreenEvent): Screen {
  switch (of) {
    case 'setup': {
      const setup = setupStep(screen.setup, event);
      return { ...screen, setup, view: viewAfter(screen.view, setup, event), overlay: overlayAfter(screen.overlay, event) };
    }
    case 'view':
      return viewStep(screen, event);
    case 'overlay':
      return { ...screen, overlay: overlayStep(screen.overlay, event) };
  }
}
