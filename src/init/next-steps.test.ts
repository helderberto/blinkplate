import { detect } from './detect';
import { nextSteps } from './next-steps';

const pnpm = detect({ files: ['pnpm-lock.yaml'], pkg: { scripts: { dev: 'vite' } } });

describe('nextSteps', () => {
  it('lists install, pages and the required check for github', () => {
    const text = nextSteps({ detection: pnpm, ci: 'github' }).join('\n');

    expect(text).toContain('pnpm add -D blinkplate');
    expect(text).toContain('pnpm exec playwright install --with-deps chromium');
    expect(text).toContain('pages');
    expect(text).toContain('gh label create blinkplate-approved');
    expect(text).toContain('required');
  });

  it('skips the label for buildkite and none', () => {
    expect(nextSteps({ detection: pnpm, ci: 'buildkite' }).join('\n')).not.toContain('gh label');
    expect(nextSteps({ detection: pnpm, ci: 'none' }).join('\n')).not.toContain('required');
  });

  it('asks for a start command when none was found', () => {
    const none = detect({ files: [], pkg: {} });

    expect(nextSteps({ detection: none, ci: 'none' }).join('\n')).toContain(
      'no dev, start or preview',
    );
    expect(nextSteps({ detection: pnpm, ci: 'none' }).join('\n')).not.toContain('no dev, start');
  });
});
