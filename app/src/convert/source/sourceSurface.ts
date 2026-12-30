import type { Offered } from './sourceOffer';
import { isConverted, type Conv } from '../run/useConverter';
import type { QuestionState } from './useSourceQuestion';

/** The one place that speaks about the source while a conversion is set up: the engines step's notice, the question before converting, each with what is offered, or none. */
export type SourceSurface =
  | { kind: 'none' }
  | { kind: 'notice' | 'question'; offered: Offered };

const NONE: SourceSurface = { kind: 'none' };

/** Which surface shows: none once a file is converted, whatever else is true, else the question while it is open, else the notice when something is offered. */
export function sourceSurface(conv: Conv, offer: QuestionState): SourceSurface {
  if (isConverted(conv)) return NONE;
  switch (offer.kind) {
    case 'none':
      return NONE;
    case 'offered':
    case 'due':
      return { kind: 'notice', offered: offer.offered };
    case 'open':
      return { kind: 'question', offered: offer.offered };
  }
}
