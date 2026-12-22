import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { PartPicker, type PartPickerSource } from '../../src/convert/PartPicker';
import { PartOffers } from '../../src/convert/done/PartOffers';
import type { PartSummary, QuestionReason } from '../../src/engine/midiremap';
import type { PickedParts } from '../../src/setup/part';
import type { Picks } from '../../src/convert/run/useConverter';
import type { PartQuestion } from '../../src/convert/parts/partQuestions';
import { typed } from '../typed';

const KIT = typed<PartSummary>({
  part: { track: 1, channel: 1 },
  trackName: 'Kit',
  hits: 12,
  plays: {
    drums: [
      { canon: 'kick.main', hits: 6 },
      { canon: 'snare1.hit', hits: 3 },
      { canon: 'china.1.hit', hits: 1 },
      { canon: 'hat.closed', hits: 1 },
    ],
    unknown: 1,
  },
});
const BASS = typed<PartSummary>({ part: { track: 2, channel: 2 }, trackName: null, hits: 30, plays: null });

function remapper(asked: (Omit<PartQuestion, 'why'> & { why?: QuestionReason })[], picks: Picks, setParts = vi.fn()) {
  return typed<PartPickerSource>({
    questions: { asked: asked.map((q) => ({ why: { kind: 'noChannelTen' }, ...q })), unreadable: [], waiting: new Set(), offers: [] },
    picks,
    src: 'ggd_invasion',
    engines: [
      { id: 'ggd_invasion', name: 'GGD Invasion', fullName: 'GetGood Drums Invasion' },
      { id: 'ezdrummer', name: 'EZdrummer 3', fullName: 'Toontrack EZdrummer 3' },
    ],
    editor: { canonOptions: [{ canon: 'kick.main', label: 'Kick', family: 'Kick' }, { canon: 'snare1.hit', label: 'Snare', family: 'Snare' }] },
    setParts,
  });
}

describe('PartPicker', () => {
  it('shows nothing when no file is asked about', () => {
    const { container } = render(<PartPicker remapper={remapper([], {})} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists each part with its track, notes and what it plays as the source', () => {
    render(<PartPicker remapper={remapper([{ file: 'song.mid', parts: [KIT, BASS] }], {})} />);
    expect(screen.getByRole('group', { name: 'Which parts of song.mid are the drums?' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Track “Kit” · channel 1/ })).not.toBeChecked();
    expect(screen.getByText('Kick · Snare · china.1.hit · +1 more')).toBeInTheDocument();
    expect(screen.getByText('1 unknown')).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Track 2 · channel 2/ })).toBeInTheDocument();
    expect(screen.getByText('What each would play as GGD Invasion:')).toBeInTheDocument();
  });

  it('says why it asks of a file with no channel 10', () => {
    render(<PartPicker remapper={remapper([{ file: 'song.mid', parts: [KIT, BASS] }], {})} />);
    expect(screen.getByText(/^Nothing in it is on channel 10, the usual drum channel, and 2 parts have notes\./)).toBeInTheDocument();
  });

  it('says why it asks of a file whose channel 10 the target plays none of, counting the notes it would drop', () => {
    const tambourine = typed<PartSummary>({ part: { track: 2, channel: 10 }, trackName: null, hits: 3, plays: null });
    const why = typed<QuestionReason>({ kind: 'channelTenUnplayed', dropped: 1, target: 'ezdrummer' });
    render(<PartPicker remapper={remapper([{ file: 'song.mid', parts: [KIT, tambourine], why }], {})} />);
    expect(screen.getByText(
      'Channel 10 holds 1 note, and EZdrummer 3 has no drum for it. Tick every drum part; the rest stays as it is.',
    )).toBeInTheDocument();
  });

  it('ticking a part picks it', async () => {
    const setParts = vi.fn();
    render(<PartPicker remapper={remapper([{ file: 'song.mid', parts: [KIT, BASS] }], {}, setParts)} />);
    await userEvent.click(screen.getByRole('checkbox', { name: /Kit/ }));
    expect(setParts).toHaveBeenLastCalledWith('song.mid', [KIT.part]);
  });

  it('unticking a picked part drops it', async () => {
    const setParts = vi.fn();
    render(<PartPicker remapper={remapper([{ file: 'song.mid', parts: [KIT, BASS] }], { 'song.mid': [KIT.part] }, setParts)} />);
    await userEvent.click(screen.getByRole('checkbox', { name: /Kit/ }));
    expect(setParts).toHaveBeenLastCalledWith('song.mid', []);
  });

  it('offers to tick the tracks named as in a file already picked', async () => {
    const setParts = vi.fn();
    const other = { ...KIT, part: { track: 3, channel: 1 } };
    render(
      <PartPicker remapper={remapper(
        [{ file: 'a.mid', parts: [KIT, BASS] }, { file: 'b.mid', parts: [BASS, other] }],
        { 'a.mid': [KIT.part] },
        setParts,
      )}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Tick the same tracks as in a.mid' }));
    expect(setParts).toHaveBeenCalledWith('b.mid', [other.part]);
  });
});

describe('PartOffers', () => {
  const withOffers: PickedParts = [KIT.part, { track: 1, channel: 10 }];
  const offers = [{ file: 'mjod.mid', parts: [KIT], withOffers }];

  it('names the notes that stayed beside channel 10', () => {
    render(<PartOffers offers={offers} onAlsoConvert={vi.fn()} />);
    expect(screen.getByText('12 notes on Track “Kit” · channel 1 in mjod.mid stayed as they were, beside the drums on channel 10.')).toBeInTheDocument();
  });

  it('Also convert them passes the offer, with its parts and the offered ones', async () => {
    const onAlsoConvert = vi.fn();
    render(<PartOffers offers={offers} onAlsoConvert={onAlsoConvert} />);
    await userEvent.click(screen.getByRole('button', { name: 'Also convert them' }));
    expect(onAlsoConvert).toHaveBeenCalledWith(offers[0]);
  });
});
