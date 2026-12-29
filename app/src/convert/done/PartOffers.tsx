import { useId } from 'react';
import type { Canon, PartSummary } from '../../engine/midiremap';
import { useT } from '../../locale/localeContext';
import { partLabel } from '../../setup/part';
import { Button } from '../../ui/Button';
import { drumsLine } from '../parts/partPlays';
import type { Offer } from '../parts/partQuestions';

interface Names {
  /** The engine the file was converted from. */
  source: string;
  labelOf: (canon: Canon) => string;
}

/** Where an offered part is, the drums it would play as the source, and how many of its notes the source does not know. */
function OfferedPart({ file, summary, names }: { file: string; summary: PartSummary; names: Names }) {
  const t = useT();
  const { plays } = summary;
  const drums = plays === null
    ? []
    : [drumsLine(plays, names.labelOf, t), plays.unknown > 0 ? t({ id: 'parts-unknown', args: { count: plays.unknown } }) : null]
        .filter((text) => text !== null);
  return (
    <li>
      <p className="wrap-anywhere">{`${file} · ${t(partLabel(summary))}`}</p>
      {drums.length > 0 && <p>{t({ id: 'done-offer-plays', args: { source: names.source, drums: drums.join(' · ') } })}</p>}
    </li>
  );
}

/** The parts one file's conversion left, and the button that converts every one of them too. */
function OfferCard({ offer, names, onAlsoConvert }: { offer: Offer; names: Names; onAlsoConvert: (offer: Offer) => void }) {
  const t = useT();
  const partsId = useId();
  const parts = offer.parts.length === 1 ? 'one' : 'several';
  return (
    <div className="
      flex flex-wrap items-center gap-x-4.5 gap-y-3.5 rounded-panel border
      border-star/35 bg-star/8 px-4 py-3.5 text-left
    "
    >
      <div className="
        flex min-w-0 flex-1 basis-64 flex-col gap-1 text-ui text-t3
      "
      >
        <p className="text-body font-semibold text-t1">
          {t({ id: 'done-offer', args: { count: offer.parts.reduce((sum, s) => sum + s.hits, 0) } })}
        </p>
        <ul id={partsId} className="flex flex-col gap-1">
          {offer.parts.map((s) => (
            <OfferedPart key={`${s.part.track}:${s.part.channel}`} file={offer.file} summary={s} names={names} />
          ))}
        </ul>
        <p>{t({ id: 'done-offer-ask', args: { parts } })}</p>
      </div>
      <Button variant="secondary" size="stack" describedBy={partsId} onClick={() => onAlsoConvert(offer)}>
        {t({ id: 'done-offer-convert', args: { parts } })}
      </Button>
    </div>
  );
}

/** The parts each conversion left as they are beside channel-10 drums in their track, with a way to convert them too. */
export function PartOffers({ offers, names, onAlsoConvert }: { offers: Offer[]; names: Names; onAlsoConvert: (offer: Offer) => void }) {
  if (offers.length === 0) return null;
  return (
    <div className="flex w-full flex-col gap-3" role="status">
      {offers.map((o) => (
        <OfferCard key={o.file} offer={o} names={names} onAlsoConvert={onAlsoConvert} />
      ))}
    </div>
  );
}
