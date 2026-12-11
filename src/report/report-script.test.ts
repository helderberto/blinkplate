import { REPORT_JS } from './report-script';
import { TOKEN_HEADER, TOKEN_META } from '@/shared/constants';

describe('REPORT_JS', () => {
  it('reads the injected token and sends it with the approval', () => {
    expect(REPORT_JS).toContain(`meta[name="${TOKEN_META}"]`);
    expect(REPORT_JS).toContain(`'${TOKEN_HEADER}': token`);
  });

  it('stays small and depends on nothing', () => {
    expect(REPORT_JS.length).toBeLessThan(9000);
    expect(REPORT_JS).not.toContain('import ');
  });
});
