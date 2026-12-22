import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DonePanel } from '../../../src/convert/done/DonePanel';
import { ConverterTip } from '../../../src/tip/ConverterTip';
import { noteDownload } from '../../../src/tip/tipNote';
import { NO_UPDATES } from '../../../src/browser/update';

import { recordDownloads } from '../../downloads';
import type { FailedFile } from '../../../src/convert/run/batch';
import type { Converted } from '../../../src/convert/run/useConverter';
import type { FileResult } from '../../../src/setup/files';
import type { Unrecognized } from '../../../src/engine/midiremap';
import type { ReportGroups, ReportView } from '../../../src/report/report';
import { reportLink, type ReportContext } from '../../../src/report/reportLink';
import { engineId, enginePair, type Loose, typed } from '../../typed';
import { storedName } from '../../../src/browser/storage';

const TIP_KEY = storedName('tip');

const REPORT = { unmappedSource: {}, fallbackUsed: {}, dropped: {}, untouched: 0, converted: 1, merged: 0, read: 1, lost: 0 };
const NONE: ReportGroups = { dropped: [], approximated: [], unrecognized: [] };
const REPORT_CONTEXT: ReportContext = {
  from: engineId('ggd_invasion'),
  to: engineId('ezdrummer'),
  lang: 'en',
  build: null,
  files: 1,
  read: 45,
  lost: 0,
  unrecognizedNotes: [],
  droppedDrums: [],
  approximatedDrums: [],
  suggested: null,
  missing: 'nearest',
  keep: 'remove',
  channel: 'auto',
};

/** What a conversion that needs nothing more from the visitor hands the panel. */
const NOTHING_MORE = {
  editedDrums: 0,
  offers: [],
  onAlsoConvert: () => {},
  fixes: null,
  readAs: null,
  waiting: [],
  onShowWaiting: () => {},
};

const result = (name: string, url: string): FileResult => ({
  name,
  url,
  bytes: new Uint8Array([1]),
  damage: [],
  report: REPORT,
  input: { name, bytes: new Uint8Array([1]) },
  picked: [],
  offers: [],
});

function view(overrides: Partial<ReportView['totals']> = {}, files: ReportView['files'] = []): ReportView {
  const totals = { dropped: 0, approximated: 0, unrecognized: 0, untouched: 0, converted: 45, read: 45, lost: 0, ...overrides };
  return {
    clean: totals.converted > 0 && !totals.dropped && !totals.approximated && !totals.unrecognized,
    totals,
    groups: NONE,
    files,
  };
}

function renderPanel({
  results = [result('groove-ezd.mid', 'blob:x')] as Converted['results'],
  failures = [] as FailedFile[],
  report = view(),
  onViewReport = vi.fn(),
  onPickSource = vi.fn(),
  onAssignNotes = vi.fn(),
  onConvertMore = vi.fn(),
  onDropMissing = undefined as (() => void) | undefined,
  editedDrums = 0,
  unrecognized = 'remove' as Unrecognized,
  heavy = false,
} = {}) {
  render(
    <>
      <ConverterTip onFocusMain={() => {}} />
      <DonePanel
        {...NOTHING_MORE}
        results={results}
        failures={failures}
        heavy={heavy}
        view={report}
        pair={enginePair('ggd_invasion', 'ezdrummer')}
        report={REPORT_CONTEXT}
        names={{ source: 'GGD Invasion', target: 'Toontrack EZdrummer 3' }}
        unrecognized={unrecognized}
        onViewReport={onViewReport}
        onPickSource={onPickSource}
        onAssignNotes={onAssignNotes}
        onConvertMore={onConvertMore}
        onDownloaded={() => noteDownload('converted', NO_UPDATES)}
        onDropMissing={onDropMissing}
        editedDrums={editedDrums}
      />
    </>,
  );
  return { onViewReport, onPickSource, onAssignNotes, onConvertMore };
}

describe('DonePanel', () => {
  it('does not offer to drop missing drums unless asked to', () => {
    renderPanel();
    expect(screen.queryByRole('button', { name: /Drop missing drums/ })).not.toBeInTheDocument();
  });

  it('offers to drop missing drums and convert again when asked to', async () => {
    const onDropMissing = vi.fn();
    renderPanel({ onDropMissing });
    await userEvent.click(screen.getByRole('button', { name: 'Drop missing drums & convert again' }));
    expect(onDropMissing).toHaveBeenCalledOnce();
  });

  it('names the result', () => {
    renderPanel();
    expect(screen.getByText('1 file converted → Toontrack EZdrummer 3')).toBeInTheDocument();
  });

  it('offers the file as the primary download', () => {
    renderPanel();
    const link = screen.getByRole('link', { name: '↓ Download .mid' });
    expect(link).toHaveAttribute('href', 'blob:x');
    expect(link).toHaveAttribute('download', 'groove-ezd.mid');
    expect(link).toHaveClass('bg-accent');
  });

  it('says how many drums were edited in the heading', () => {
    renderPanel({ editedDrums: 3 });
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent(
      '1 file converted → Toontrack EZdrummer 3 · 3 drums edited',
    );
  });

  it('says one drum was edited', () => {
    renderPanel({ editedDrums: 1 });
    expect(screen.getByRole('heading', { level: 3 })).toHaveTextContent('· 1 drum edited');
  });

  it('tags each outcome, approximated bright', () => {
    renderPanel({ report: view({ approximated: 3, dropped: 2, unrecognized: 51, untouched: 168 }) });
    expect(screen.getByText('45 notes converted')).toBeInTheDocument();
    expect(screen.getByText('3 approximated')).toHaveAttribute('data-tone', 'bright');
    expect(screen.getByText('2 dropped')).toHaveAttribute('data-tone', 'danger');
    expect(screen.getByText('51 unrecognized')).toBeInTheDocument();
    expect(screen.getByText('168 on other channels unchanged')).toBeInTheDocument();
  });

  it('a heavy loss shows the warning tone and says how many notes were left out', () => {
    renderPanel({ report: view({ unrecognized: 15, read: 60, lost: 15 }), heavy: true });
    expect(screen.getByRole('img', { name: 'Warning' })).toBeInTheDocument();
    expect(screen.getByText('15 of 60 notes were left out of the file.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Download \.mid/ })).toBeInTheDocument();
  });

  it('shows the warning tone when nothing was converted, and still offers the download', () => {
    renderPanel({ report: view({ converted: 0, read: 0, untouched: 12 }) });
    expect(screen.getByRole('img', { name: 'Warning' })).toBeInTheDocument();
    expect(screen.queryByText(/were left out of the file/)).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Download \.mid/ })).toBeInTheDocument();
  });

  it('names each file left waiting for its drum parts, with a way to its question', async () => {
    const onShowWaiting = vi.fn();
    render(
      <DonePanel
        {...NOTHING_MORE}
        results={[result('groove-ezd.mid', 'blob:x')] as Converted['results']}
        failures={[]}
        heavy={false}
        view={view()}
        pair={enginePair('ggd_invasion', 'ezdrummer')}
        report={REPORT_CONTEXT}
        names={{ source: 'GGD Invasion', target: 'Toontrack EZdrummer 3' }}
        unrecognized="remove"
        onViewReport={vi.fn()}
        onPickSource={vi.fn()}
        onAssignNotes={vi.fn()}
        onConvertMore={vi.fn()}
        onDownloaded={vi.fn()}
        waiting={['split.mid', 'band.mid']}
        onShowWaiting={onShowWaiting}
      />,
    );
    expect(screen.getByText('split.mid was left out: its drum parts are not picked.')).toBeInTheDocument();
    expect(screen.getByText('band.mid was left out: its drum parts are not picked.')).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole('button', { name: 'Pick its drum parts' })[1]);
    expect(onShowWaiting).toHaveBeenCalledExactlyOnceWith('band.mid');
  });

  it('keeps the accent tone below a quarter lost', () => {
    renderPanel({ report: view({ unrecognized: 14, read: 60, lost: 14 }) });
    expect(screen.getByRole('img', { name: 'Done' })).toBeInTheDocument();
    expect(screen.queryByText(/were left out of the file/)).not.toBeInTheDocument();
  });

  it('shows only the tags that apply', () => {
    renderPanel();
    expect(screen.getByText('45 notes converted')).toBeInTheDocument();
    expect(screen.queryByText(/approximated|dropped|unrecognized|unchanged/)).not.toBeInTheDocument();
  });

  it('says when nothing was converted', () => {
    renderPanel({ report: view({ converted: 0, untouched: 1188 }) });
    expect(screen.getByText('nothing converted')).toHaveAttribute('data-tone', 'danger');
    expect(screen.queryByText(/notes converted/)).not.toBeInTheDocument();
  });

  const renderFailingBatch = () =>
    renderPanel({
      results: [result('a-ezd.mid', 'blob:a'), result('b-ezd.mid', 'blob:b')],
      failures: [{ name: 'c.mid', error: { kind: 'badMidi', detail: 'invalid midi' } }],
      report: view({ approximated: 2 }, typed<ReportView['files']>([
        { name: 'a-ezd.mid', groups: NONE, totals: { dropped: 0, approximated: 0, unrecognized: 0, untouched: 0, converted: 10, read: 10, lost: 0 } },
        {
          name: 'b-ezd.mid',
          groups: { ...NONE, approximated: [{ label: 'Ride Bell', sub: 'Ride', count: 2, canon: 'ride.1.bell' }] },
          totals: { dropped: 0, approximated: 2, unrecognized: 0, untouched: 0, converted: 10, read: 10, lost: 0 },
        },
      ])),
    });

  it('names a batch result and counts its failures', () => {
    renderFailingBatch();
    expect(screen.getByText('2 files converted → Toontrack EZdrummer 3')).toBeInTheDocument();
    expect(screen.getByText('1 failed')).toHaveAttribute('data-tone', 'danger');
  });

  it('offers a zip of a batch', () => {
    renderFailingBatch();
    expect(screen.getByRole('button', { name: '↓ Download 2 files (.zip)' })).toBeInTheDocument();
  });

  it('lists every file of a batch, failures inline', () => {
    renderFailingBatch();
    const files = screen.getByRole('list', { name: 'Converted files' });
    const [a, b, c] = within(files).getAllByRole('listitem');
    expect(a).toHaveTextContent('a-ezd.mid');
    expect(a).toHaveTextContent('clean');
    expect(within(a).getByRole('link', { name: '↓ .mid' })).toHaveAttribute('href', 'blob:a');
    expect(b).toHaveTextContent('2 approx');
    expect(c).toHaveTextContent('c.mid');
    expect(c).toHaveTextContent('Not a MIDI file this converter can read Details: invalid midi');
  });

  it('keeps a single file off the per-file list', () => {
    renderPanel();
    expect(screen.queryByRole('list', { name: 'Converted files' })).not.toBeInTheDocument();
  });

  describe('tip', () => {
    const tip = () => screen.queryByRole('group', { name: 'Leave a tip' });
    const download = () => userEvent.click(screen.getByRole('link', { name: '↓ Download .mid' }));

    beforeEach(() => localStorage.setItem(TIP_KEY, JSON.stringify({ downloads: 2 })));

    it('asks nothing on a visitor\'s first two saved files', async () => {
      localStorage.clear();
      renderPanel();
      await download();
      await download();
      expect(tip()).not.toBeInTheDocument();
      await download();
      expect(tip()).toBeVisible();
    });

    it('gives focus back to the download it asked after when closed', async () => {
      renderPanel();
      await download();
      await userEvent.click(within(tip()!).getByRole('button', { name: 'Close' }));
      expect(screen.getByRole('link', { name: '↓ Download .mid' })).toHaveFocus();
    });

    it('floats at the top of the screen', async () => {
      renderPanel();
      await download();
      expect(tip()).toHaveClass('toast-tip');
    });

    it('closes with its close button', async () => {
      renderPanel();
      await download();
      await userEvent.click(within(tip()!).getByRole('button', { name: 'Close' }));
      expect(tip()).not.toBeInTheDocument();
    });

    it('does not ask again the same day, closed or not', async () => {
      renderPanel();
      await download();
      expect(tip()).toBeVisible();
      cleanup();
      renderPanel();
      await download();
      expect(tip()).not.toBeInTheDocument();
    });

    it('closes once a tip is chosen', async () => {
      renderPanel();
      await download();
      await userEvent.click(within(tip()!).getByRole('link', { name: '€5' }));
      expect(tip()).not.toBeInTheDocument();
    });

    it('remembers a chosen tip', async () => {
      renderPanel();
      await download();
      await userEvent.click(within(tip()!).getByRole('link', { name: '€5' }));
      expect(JSON.parse(localStorage.getItem(TIP_KEY)!).tippedAt).toEqual(expect.any(Number));
    });

    it('closes on Escape while focus is inside', async () => {
      renderPanel();
      await download();
      within(tip()!).getByRole('link', { name: '€3' }).focus();
      await userEvent.keyboard('{Escape}');
      expect(tip()).not.toBeInTheDocument();
    });

    it('asks only once the file is downloaded', async () => {
      renderPanel();
      expect(tip()).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('link', { name: '↓ Download .mid' }));
      expect(tip()).toBeVisible();
    });

    it('asks in plain words, without a signature', async () => {
      renderPanel();
      await userEvent.click(screen.getByRole('link', { name: '↓ Download .mid' }));
      expect(tip()).not.toHaveTextContent('null.crimson');
    });

    it('asks for a batch only once a file of it is downloaded', async () => {
      renderPanel({ results: [result('a.mid', 'blob:a'), result('b.mid', 'blob:b')] });
      expect(tip()).not.toBeInTheDocument();
      await userEvent.click(screen.getAllByRole('link', { name: '↓ .mid' })[0]);
      expect(tip()).toBeVisible();
    });

    it('offers three amounts and any other, each on its own Stripe page', async () => {
      renderPanel();
      await userEvent.click(screen.getByRole('link', { name: '↓ Download .mid' }));
      const links = within(tip()!).getAllByRole('link');
      expect(links.map((l) => [l.textContent, l.getAttribute('href')])).toEqual([
        ['€3', 'https://buy.stripe.com/aFacN5bdV6xx5Pg8ZG6wE00'],
        ['€5', 'https://buy.stripe.com/dRm8wPdm39JJb9A2Bi6wE01'],
        ['€10', 'https://buy.stripe.com/5kQeVddm3aNN91sa3K6wE02'],
        ['Other amount', 'https://buy.stripe.com/eVq7sL81J4pp91s1xe6wE03'],
      ]);
    });

    it('opens each amount in a new tab', async () => {
      renderPanel();
      await userEvent.click(screen.getByRole('link', { name: '↓ Download .mid' }));
      const links = within(tip()!).getAllByRole('link');
      for (const link of links) {
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener');
      }
    });

    it('marks the middle amount as the suggested one', async () => {
      renderPanel();
      await userEvent.click(screen.getByRole('link', { name: '↓ Download .mid' }));
      const [three, five, ten] = within(tip()!).getAllByRole('link');
      expect(five).toHaveClass('tip-amount-featured');
      expect(three).not.toHaveClass('tip-amount-featured');
      expect(ten).not.toHaveClass('tip-amount-featured');
    });
  });

  it('links a wrong mapping to the no-account form, told what the conversion was', () => {
    renderPanel();
    const link = screen.getByRole('link', { name: 'Wrong mapping? Report it' });
    expect(link).toHaveAttribute('href', reportLink(REPORT_CONTEXT));
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener');
  });

  it('opens the report', async () => {
    const { onViewReport } = renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'View report →' }));
    expect(onViewReport).toHaveBeenCalledOnce();
  });

  it('starts over', async () => {
    const { onConvertMore } = renderPanel();
    await userEvent.click(screen.getByRole('button', { name: 'Convert more' }));
    expect(onConvertMore).toHaveBeenCalledOnce();
  });

  describe('zip download', () => {
    const downloads = recordDownloads();

    const renderBatch = () => renderPanel({ results: [result('a.mid', 'blob:a'), result('b.mid', 'blob:b')] });

    it('saves nothing until the zip button is pressed', () => {
      renderBatch();
      expect(downloads()).toEqual([]);
    });

    it("saves the zip under the target engine's code", async () => {
      renderBatch();
      await userEvent.click(screen.getByRole('button', { name: '↓ Download 2 files (.zip)' }));
      expect(downloads()).toHaveLength(1);
      expect(downloads()).toContainEqual({ name: 'remapped-EZD.zip', blob: expect.any(Blob) });
    });

    it('does not zip a single result', () => {
      renderPanel();
      expect(downloads()).toEqual([]);
      expect(screen.queryByRole('button', { name: /\.zip/ })).not.toBeInTheDocument();
    });
  });

  describe('removed notes', () => {
    it('says plainly how many notes the source layout did not have and that they were removed', () => {
      renderPanel({ report: view({ unrecognized: 7 }) });
      expect(
        screen.getByText("7 notes in your file aren't in the GGD Invasion layout, so they were removed. Wrong source?"),
      ).toBeInTheDocument();
    });

    it('says it of a single note', () => {
      renderPanel({ report: view({ unrecognized: 1 }) });
      expect(
        screen.getByText("1 note in your file isn't in the GGD Invasion layout, so it was removed. Wrong source?"),
      ).toBeInTheDocument();
    });

    it('keeps the neutral tag beside the sentence', () => {
      renderPanel({ report: view({ unrecognized: 7 }) });
      expect(screen.getByText('7 unrecognized')).toBeInTheDocument();
    });

    it('says nothing when every note was recognized', () => {
      renderPanel({ report: view({ dropped: 2 }) });
      expect(screen.queryByText(/were removed/)).not.toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Pick another source' })).not.toBeInTheDocument();
    });

    it('is a sentence, not an alert', () => {
      renderPanel({ report: view({ unrecognized: 7 }) });
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('offers to pick another source', async () => {
      const { onPickSource } = renderPanel({ report: view({ unrecognized: 7 }) });
      await userEvent.click(screen.getByRole('button', { name: 'Pick another source' }));
      expect(onPickSource).toHaveBeenCalledOnce();
    });

    it('offers to assign the notes, handing over each unrecognized note', async () => {
      const { onAssignNotes, onViewReport } = renderPanel({
        report: {
          ...view({ unrecognized: 3 }),
          groups: {
            ...NONE,
            unrecognized: typed<ReportGroups['unrecognized']>([
              { label: 'C#-1', count: 2, note: 1, kept: null },
              { label: 'C#3', count: 1, note: 49, kept: null },
            ]),
          },
        },
      });
      await userEvent.click(screen.getByRole('button', { name: 'Assign the notes' }));
      expect(onAssignNotes).toHaveBeenCalledExactlyOnceWith([1, 49]);
      expect(onViewReport).not.toHaveBeenCalled();
    });
  });

  describe('kept notes', () => {
    const kept = (count: number) => renderPanel({ report: view({ unrecognized: count }), unrecognized: 'keep' });

    it('says the notes the source layout did not have stayed on their note numbers', () => {
      kept(7);
      expect(
        screen.getByText("7 notes in your file aren't in the GGD Invasion layout, so they stayed on their note numbers. Wrong source?"),
      ).toBeInTheDocument();
    });

    it('says it of a single note', () => {
      kept(1);
      expect(
        screen.getByText("1 note in your file isn't in the GGD Invasion layout, so it stayed on its note number. Wrong source?"),
      ).toBeInTheDocument();
    });

    const onto = (entries: Loose<ReportGroups['unrecognized']>) => renderPanel({
      report: {
        ...view({ unrecognized: entries.reduce((n, e) => n + e.count, 0) }),
        groups: { ...NONE, unrecognized: typed<ReportGroups['unrecognized']>(entries) },
      },
      unrecognized: 'keep',
    });

    it('names the target drums the kept notes now play', () => {
      onto([
        { label: 'C0', count: 2, note: 24, kept: { drum: 'Kick' } },
        { label: 'D0', count: 1, note: 26, kept: { drum: 'Snare' } },
        { label: 'C#-1', count: 4, note: 1, kept: { drum: null } },
      ]);
      expect(screen.getByText('3 of them now play Toontrack EZdrummer 3 drums: C0 Kick, D0 Snare.')).toBeInTheDocument();
    });

    it('names the one target drum a single kept note now plays', () => {
      onto([{ label: 'C0', count: 1, note: 24, kept: { drum: 'Kick' } }]);
      expect(screen.getByText('1 of them now plays this Toontrack EZdrummer 3 drum: C0 Kick.')).toBeInTheDocument();
    });

    it('says nothing of target drums when every kept note is on a free number', () => {
      onto([{ label: 'C#-1', count: 4, note: 1, kept: { drum: null } }]);
      expect(screen.queryByText(/of them now play/)).not.toBeInTheDocument();
    });

    it('does not say they were removed', () => {
      kept(7);
      expect(screen.queryByText(/removed/)).not.toBeInTheDocument();
    });

    it('still counts them as unrecognized', () => {
      kept(7);
      expect(screen.getByText('7 unrecognized')).toBeInTheDocument();
    });

    it('still offers to pick another source', async () => {
      const { onPickSource } = kept(7);
      await userEvent.click(screen.getByRole('button', { name: 'Pick another source' }));
      expect(onPickSource).toHaveBeenCalledOnce();
    });

    it('still offers to assign the notes', async () => {
      const { onAssignNotes } = kept(7);
      await userEvent.click(screen.getByRole('button', { name: 'Assign the notes' }));
      expect(onAssignNotes).toHaveBeenCalledOnce();
    });
  });
});

describe('DonePanel damaged files', () => {
  beforeEach(cleanup);

  it('names the damaged file as it was added, not as it was saved', () => {
    const damaged: FileResult = {
      ...result('cut-ezd.mid', 'blob:y'),
      input: { name: 'cut.mid', bytes: new Uint8Array([1]) },
      damage: [{ kind: 'tracksMissing', declared: 3, read: 2 }],
    };
    renderPanel({ results: [damaged] as Converted['results'] });
    expect(screen.getByText(/^cut\.mid was damaged/)).toBeTruthy();
  });

  it('says where each track of a damaged file stops', () => {
    const damaged: FileResult = {
      ...result('cut-ezd.mid', 'blob:y'),
      damage: [
        { kind: 'trackCut', track: 2, at: { bar: 17 }, eventsRead: 300 },
        { kind: 'tracksMissing', declared: 3, read: 2 },
      ],
    };
    renderPanel({ results: [damaged] as Converted['results'] });
    expect(screen.getByText(/Track 2 stops at bar 17/)).toBeTruthy();
    expect(screen.getByText(/says it has 3 tracks; only 2 could be read/)).toBeTruthy();
  });

  it('says nothing about damage when no file was damaged', () => {
    renderPanel();
    expect(screen.queryByText(/was damaged/)).toBeNull();
  });
});
