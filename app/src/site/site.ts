import { localePath } from '../locale/locale';
import { ROUTE_PATHS, SECTION_MESSAGES, SECTION_SLUGS, type Locale, type Message, type MessageId, type NavTarget, type RouteName, type SitePath } from '../generated/i18n';

/** Where a nav or footer link goes from a `locale` page. */
export function href(target: NavTarget, locale: Locale = 'en'): SitePath {
  if ('route' in target) return localePath(locale, ROUTE_PATHS[target.route]);
  return localePath(locale, `/${SECTION_SLUGS[target.section]}/`);
}

/** The English address of the conversion table from engine `src` to engine `tgt`. */
export function pairPath(src: string, tgt: string): SitePath {
  const slug = (id: string) => id.replace(/_/g, '-');
  return `/convert/${slug(src)}-to-${slug(tgt)}/`;
}

/** The name a navigation target has in `content/structure.json`: its route or its section. */
export function targetName(target: NavTarget) {
  return 'route' in target ? target.route : target.section;
}

const ROUTE_LABELS = {
  converter: 'nav-converter',
  noteMaps: 'nav-note-maps',
  drumMaps: 'nav-drum-maps',
} as const satisfies Record<RouteName, MessageId>;

export function targetLabel(target: NavTarget): Message {
  if ('route' in target) return { id: ROUTE_LABELS[target.route] };
  return { id: SECTION_MESSAGES[target.section].label };
}
