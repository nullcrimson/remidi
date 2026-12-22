import tip from '../../../content/tip.json';
import { LOCALES } from '../generated/i18n';
import { useLocale } from '../locale/localeContext';
import { track } from '../stats/stats';
import { amountAnswer, answerTip, tipEuros, type TipAnswer } from './tipAsk';
import { Toast } from '../ui/Toast';

/**
 * The ask for a tip, pinned to the top of the screen: a short note and Stripe links, each
 * in a new tab. Choosing one is remembered so the ask pauses; `onClose` hides it and says
 * whether focus was inside it.
 */
export function TipToast({ onClose }: { onClose: (hadFocus: boolean) => void }) {
  const { translator } = useLocale();
  const { t, locale } = translator;
  const euros = tipEuros(LOCALES[locale].langTag);
  const answer = (given: TipAnswer, hadFocus: boolean) => {
    track('tip-answered', answerTip(given, 'converter'));
    onClose(hadFocus);
  };

  return (
    <Toast
      tone="tip"
      role="group"
      label={t({ id: 'tip-amounts' })}
      lead={<p className="tip-cup text-ui/relaxed text-t3">{t({ id: 'tip-ask' })}</p>}
      onClose={(hadFocus) => answer('closed', hadFocus)}
    >
      {(focusInside) => (
        <ul className="flex flex-wrap items-center gap-2">
          {tip.amounts.map((a) => (
            <li key={a.href}>
              <a
                href={a.href}
                target="_blank"
                rel="noopener"
                data-euros={a.euros}
                onClick={() => answer(amountAnswer(a.euros), focusInside())}
                className={'featured' in a && a.featured
                  ? `tip-amount tip-amount-featured`
                  : `tip-amount`}
              >
                {euros.format(a.euros)}
              </a>
            </li>
          ))}
          <li className="ml-1">
            <a
              href={tip.other}
              target="_blank"
              rel="noopener"
              onClick={() => answer('other', focusInside())}
              className="prose-link text-ui"
            >
              {t({ id: 'tip-other' })}
            </a>
          </li>
        </ul>
      )}
    </Toast>
  );
}
