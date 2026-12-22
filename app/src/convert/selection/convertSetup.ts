import type { ChannelScope, PairSetup } from '../../engine/midiremap';
import type { Setup } from '../../setup/setup';
import { viaKind, type Left, type SrcViaKind } from '../../setup/source';

/** What the question before converting led to: not asked, converted anyway, or switched to a suggestion or the other way. */
export type Asked = 'none' | 'anyway' | 'switched';

/**
 * Everything one conversion runs from and reports: the pair, its edits and settings, the open
 * preset, how the source came to be and what the question before converting led to.
 */
export interface ConvertSetup extends PairSetup {
  channel: ChannelScope;
  presetId: string | null;
  via: SrcViaKind;
  asked: Asked;
}

/** What a result made from `setup` depends on besides the files: a result made under another key is stale. */
export function keyFor({ pair, channel, missing, unrecognized, overrides }: ConvertSetup): string {
  return JSON.stringify({ pair, channel, missing, unrecognized, overrides });
}

/** What one conversion of `setup` runs from, once both engines are chosen. */
export function convertSetupOf(setup: Setup, asked: Asked): ConvertSetup | null {
  const { src, tgt, edits, srcEdits, channel, missing, unrecognized, presetId } = setup;
  if (src === null || tgt === null) return null;
  return { pair: { src: src.id, tgt }, overrides: { edits, srcEdits }, channel, missing, unrecognized, presetId, via: viaKind(src.via), asked };
}

/** What taking a suggestion from `setup` leaves behind, for the way back. */
export function leftBy({ pair, overrides, presetId }: ConvertSetup): Left {
  return { pair, overrides, presetId };
}
