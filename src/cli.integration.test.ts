import { runCli } from './cli';
import { EXIT } from '@/shared/constants';
import { commitHtml, createSite, git, it, page } from '@/test-support';

const HTML = page('<h1>Pricing</h1>');

const capture = (dir: string) => {
  const out: string[] = [];
  const io = {
    stdout: { write: (chunk: string) => out.push(chunk) > 0 },
    stderr: { write: (chunk: string) => out.push(chunk) > 0 },
    cwd: () => dir,
    env: {},
  };
  return { io, out };
};

describe('runCli run --comment', () => {
  it('keeps the gate result and skips the comment without a token', async ({ tempDir }) => {
    await createSite({ dir: tempDir, html: HTML });
    git(tempDir, ['switch', '--quiet', '-c', 'feature']);
    await commitHtml({ dir: tempDir, html: HTML, message: 'docs only' });
    const { io, out } = capture(tempDir);

    expect(await runCli(['run', '--base', 'main', '--comment'], io)).toBe(EXIT.ok);
    expect(out.join('')).toContain('Comment skipped');
  });
});

describe('runCli init', () => {
  it('writes the files in the current directory', async ({ tempDir }) => {
    const { io, out } = capture(tempDir);

    expect(await runCli(['init', '--ci', 'none'], io)).toBe(EXIT.ok);
    expect(out.join('')).toContain('created blinkplate.config.json');
  });
});
