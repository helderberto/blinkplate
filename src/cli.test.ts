import { runCli } from './cli';
import { EXIT, USAGE } from '@/shared/constants';

const capture = () => {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: {
      stdout: { write: (chunk: string) => out.push(chunk) > 0 },
      stderr: { write: (chunk: string) => err.push(chunk) > 0 },
      cwd: () => '/nowhere',
      env: {},
    },
    out,
    err,
  };
};

describe('runCli', () => {
  it('prints usage and succeeds with --help', async () => {
    const { io, out } = capture();

    expect(await runCli(['--help'], io)).toBe(EXIT.ok);
    expect(out.join('')).toBe(USAGE);
  });

  it('prints usage and succeeds with no arguments', async () => {
    const { io, out } = capture();

    expect(await runCli([], io)).toBe(EXIT.ok);
    expect(out.join('')).toBe(USAGE);
  });

  it('prints the version', async () => {
    const { io, out } = capture();

    expect(await runCli(['--version'], io)).toBe(EXIT.ok);
    expect(out.join('')).toMatch(/^\d+\.\d+\.\d+\n$/);
  });

  it('fails with a setup error on an unknown command', async () => {
    const { io, err } = capture();

    expect(await runCli(['nope'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('Unknown command: nope');
    expect(err.join('')).toContain(USAGE);
  });

  it('fails with a setup error on an unknown option', async () => {
    const { io, err } = capture();

    expect(await runCli(['run', '--bse', 'main'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('--bse');
  });

  it('runs decide and needs the event file', async () => {
    const { io, err } = capture();

    expect(await runCli(['decide'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('GITHUB_EVENT_PATH is not set');
  });

  it('rejects a --name with characters outside letters, digits, - and _', async () => {
    const { io, err } = capture();

    expect(await runCli(['run', '--base', 'main', '--name', 'a b'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('--name "a b"');
  });

  it('asks for --base before running', async () => {
    const { io, err } = capture();

    expect(await runCli(['run'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('run needs --base');
  });

  it('reports a setup error from the run without a stack trace', async () => {
    const { io, err } = capture();

    expect(await runCli(['run', '--base', 'main'], io)).toBe(EXIT.error);
    expect(err.join('')).toBe('blinkplate: Config not found: /nowhere/blinkplate.config.json\n');
  });

  it('reports a missing token for comment as a setup error', async () => {
    const { io, err } = capture();

    expect(await runCli(['comment', '--pr', '1'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('GITHUB_TOKEN');
  });

  it('rejects an unknown --ci value for init', async () => {
    const { io, err } = capture();

    expect(await runCli(['init', '--ci', 'jenkins'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('--ci must be github, buildkite or none');
  });

  it('asks for a folder or pull request url before reviewing', async () => {
    const { io, err } = capture();

    expect(await runCli(['review'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('review needs a report folder or a GitHub pull request URL');
  });

  it('reports a missing report folder for review', async () => {
    const { io, err } = capture();

    expect(await runCli(['review', './nope', '--no-browser'], io)).toBe(EXIT.error);
    expect(err.join('')).toContain('No report found in /nowhere/nope');
  });
});
