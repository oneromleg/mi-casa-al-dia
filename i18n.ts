import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import ar from './locales/ar.json';
import bn from './locales/bn.json';
import cs from './locales/cs.json';
import da from './locales/da.json';
import de from './locales/de.json';
import en from './locales/en.json';
import es from './locales/es.json';
import fa from './locales/fa.json';
import fi from './locales/fi.json';
import fr from './locales/fr.json';
import he from './locales/he.json';
import hi from './locales/hi.json';
import hu from './locales/hu.json';
import id from './locales/id.json';
import it from './locales/it.json';
import ja from './locales/ja.json';
import ko from './locales/ko.json';
import ms from './locales/ms.json';
import nl from './locales/nl.json';
import no from './locales/no.json';
import pl from './locales/pl.json';
import pt from './locales/pt.json';
import ro from './locales/ro.json';
import ru from './locales/ru.json';
import sv from './locales/sv.json';
import sw from './locales/sw.json';
import th from './locales/th.json';
import tl from './locales/tl.json';
import tr from './locales/tr.json';
import uk from './locales/uk.json';
import vi from './locales/vi.json';
import zh from './locales/zh.json';
import el from './locales/el.json';

// Supported languages: ar, bn, cs, da, de, el, en, es, fa, fi, fr, he, hi, hu, id, it, ja, ko, ms, nl, no, pl, pt, ro, ru, sv, sw, th, tl, tr, uk, vi, zh.

const supportedLanguages = [
  'ar', 'bn', 'cs', 'da', 'de', 'el', 'en', 'es', 'fa', 'fi', 'fr',
  'he', 'hi', 'hu', 'id', 'it', 'ja', 'ko', 'ms', 'nl', 'no', 'pl',
  'pt', 'ro', 'ru', 'sv', 'sw', 'th', 'tl', 'tr', 'uk', 'vi', 'zh',
];

const normalizeLanguageCode = (languageCode?: string | null) => {
  const code = languageCode?.toLowerCase().split(/[-_]/)[0];
  if (code === 'nb' || code === 'nn') return 'no';
  if (code === 'fil') return 'tl';
  if (code === 'iw') return 'he';
  if (code === 'in') return 'id';
  return code;
};

const deviceLanguage = getLocales()
  .map((locale) => normalizeLanguageCode(locale.languageCode))
  .find((code): code is string =>
    !!code && supportedLanguages.includes(code)
  ) ?? 'en';

i18n.use(initReactI18next).init({
  resources: {
    ar: { translation: ar },
    bn: { translation: bn },
    cs: { translation: cs },
    da: { translation: da },
    de: { translation: de },
    en: { translation: en },
    es: { translation: es },
    fa: { translation: fa },
    fi: { translation: fi },
    fr: { translation: fr },
    he: { translation: he },
    hi: { translation: hi },
    hu: { translation: hu },
    id: { translation: id },
    it: { translation: it },
    ja: { translation: ja },
    ko: { translation: ko },
    ms: { translation: ms },
    nl: { translation: nl },
    no: { translation: no },
    pl: { translation: pl },
    pt: { translation: pt },
    ro: { translation: ro },
    ru: { translation: ru },
    sv: { translation: sv },
    sw: { translation: sw },
    th: { translation: th },
    tl: { translation: tl },
    tr: { translation: tr },
    uk: { translation: uk },
    vi: { translation: vi },
    zh: { translation: zh },
    el: { translation: el },
  },
  lng: deviceLanguage,
  fallbackLng: 'en',
  load: 'languageOnly',
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
