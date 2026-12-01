import { FluentBundle, FluentResource, type FluentVariable } from '@fluent/bundle';
import { FluentParser, FluentSerializer, Transformer, type Resource, type TextElement } from '@fluent/syntax';
import { pseudoLocalizeString } from 'pseudo-localization';
import { readFileSync } from 'node:fs';

const ftl = (code: string) => readFileSync(new URL(`../../locales/${code}/app.ftl`, import.meta.url), 'utf8');

class Pseudo extends Transformer {
  visitTextElement(node: TextElement) {
    node.value = `[${pseudoLocalizeString(node.value, { strategy: 'accented' })}]`;
    return node;
  }
}

/** English messages pseudo-localized: accented, longer, bracketed so clipping shows at either end. */
export function pseudoFtl(): string {
  const resource = new FluentParser({ withSpans: false }).parse(ftl('en'));
  return new FluentSerializer().serialize(new Pseudo().visit(resource) as Resource);
}

/** The pseudo-locale: English messages with every text widened and accented. */
export const PSEUDO = 'en-XA';

/** Formats a message of `code` (or the pseudo-locale), for accessible names in tests. */
export function messages(code: string) {
  const bundle = new FluentBundle(code === PSEUDO ? 'en' : code, { useIsolating: false });
  bundle.addResource(new FluentResource(code === PSEUDO ? pseudoFtl() : ftl(code)));
  return (id: string, args?: Record<string, FluentVariable>) => bundle.formatPattern(bundle.getMessage(id)!.value!, args);
}

/** What an argument of a message pattern stands for: any number, or any text. */
type Wildcard = 'number' | 'text';

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const WILDCARD: Record<Wildcard, string> = { number: '\\d+', text: '.+' };

/** Literal values an argument takes, each choosing its own variant; with `rest`, also any value of that kind. */
interface Literals {
  values: readonly (string | number)[];
  rest?: Wildcard;
}

/** One value an argument is formatted with: a literal, or a wildcard standing for any value of its kind. */
type Choice = { name: string; literal: string | number } | { name: string; wildcard: Wildcard };

const token = (name: string) => `@${name}@`;

function choicesOf(name: string, arg: Wildcard | Literals): Choice[] {
  if (typeof arg === 'string') return [{ name, wildcard: arg }];
  const literals: Choice[] = arg.values.map((literal) => ({ name, literal }));
  return arg.rest === undefined ? literals : [...literals, { name, wildcard: arg.rest }];
}

/**
 * The whole English text of message `id` as a pattern, each argument of `args` standing for
 * what it is given as: a wildcard takes the message's default variant of a selector on it, and
 * literals add the variant each of them chooses.
 */
export function englishPattern(id: string, args: Record<string, Wildcard | Literals>): RegExp {
  const format = messages('en');
  const combos = Object.entries(args).reduce<Choice[][]>(
    (sofar, [name, arg]) => sofar.flatMap((combo) => choicesOf(name, arg).map((choice) => [...combo, choice])),
    [[]],
  );
  const patterns = combos.map((combo) => combo.reduce(
    (source, choice) => ('wildcard' in choice ? source.replaceAll(token(choice.name), WILDCARD[choice.wildcard]) : source),
    escaped(format(id, Object.fromEntries(combo.map((choice) => [choice.name, 'literal' in choice ? choice.literal : token(choice.name)])))),
  ));
  return new RegExp(`^(?:${[...new Set(patterns)].join('|')})$`);
}
