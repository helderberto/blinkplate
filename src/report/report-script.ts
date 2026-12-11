import { DECIDE_JS } from './report-script-decide';
import { NAV_JS } from './report-script-nav';

export const REPORT_JS = `${NAV_JS}${DECIDE_JS}`.replaceAll(/^\s+/gm, '');
