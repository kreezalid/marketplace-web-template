import de from '../messages/de.json';
import en from '../messages/en.json';
import es from '../messages/es.json';
import fr from '../messages/fr.json';
import { type Locale, type Translate, translate } from './i18n.ts';

const dictionaries = { en, fr, de, es } satisfies Record<Locale, unknown>;

/** The translator of a locale: `t('search.results', { count: 12 })`. */
export function getTranslator(locale: Locale): Translate {
  const messages = dictionaries[locale];
  return (key, values) => translate(messages, key, values);
}
