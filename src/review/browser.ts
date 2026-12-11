import { spawn } from 'node:child_process';

interface OpenerOptions {
  readonly platform: NodeJS.Platform;
  readonly url: string;
}

export const openerFor = ({ platform, url }: OpenerOptions) => {
  if (platform === 'darwin') {
    return { command: 'open', args: [url] };
  }
  if (platform === 'win32') {
    return { command: 'cmd', args: ['/c', 'start', '""', url] };
  }
  return { command: 'xdg-open', args: [url] };
};

interface OpenBrowserOptions extends OpenerOptions {
  readonly env: NodeJS.ProcessEnv;
}

export const openBrowser = ({ env, ...options }: OpenBrowserOptions): void => {
  const { command, args } = openerFor(options);
  spawn(command, args, { env, stdio: 'ignore', detached: true })
    .on('error', () => undefined)
    .unref();
};
