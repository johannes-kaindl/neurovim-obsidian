// The plugin's entry to the texts: importing `t` from here also registers the dictionaries (`./strings`), so no
// module — and no test of a pure module — can reach `t()` with an empty dictionary and get raw keys back.
import './strings';
export { getLang, pickLang, setLang, t } from '../vendor/kit/i18n';
