import { runFilterScript } from './pageFilter';
import { runHandoffScript } from './pageHandoff';
import { runTipScript } from './pageTip';
import { isNarrowScreen } from '../ui/breakpoint';
import { runLocaleScript } from './pageLocale';

runLocaleScript(document, navigator.languages, location);
runFilterScript(document);
runHandoffScript(document, navigator);
runTipScript(document, isNarrowScreen);
