import { randomBytes, timingSafeEqual } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { extname, resolve, sep } from 'node:path';

import { approvePages } from './approve';
import { TOKEN_HEADER, TOKEN_META } from '@/shared/constants';
import { SetupError } from '@/shared/errors';
import { applyDecisions } from '@/status/apply';
import { readStatusData } from '@/status/data';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json',
};

const MAX_BODY = 64 * 1024;

interface ServeOptions {
  readonly dir: string;
  readonly port: number;
  readonly cwd: string;
  readonly trailer: string;
  readonly env: NodeJS.ProcessEnv;
}

const listen = ({ server, port }: { server: Server; port: number }) =>
  new Promise<Server>((done, fail) => {
    server.once('error', fail);
    server.listen(port, '127.0.0.1', () => {
      server.off('error', fail);
      done(server);
    });
  });

const fileFor = (root: string, url: string | undefined) => {
  const path = decodeURIComponent(new URL(url ?? '/', 'http://report').pathname);
  const file = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`);
  return file.startsWith(`${root}${sep}`) ? file : null;
};

const sameToken = (given: string | string[] | undefined, token: string) => {
  const actual = Buffer.from(typeof given === 'string' ? given : '');
  const expected = Buffer.from(token);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

const send = (res: ServerResponse, reply: { status: number; body: unknown }) => {
  res.writeHead(reply.status, { 'content-type': 'application/json' });
  res.end(JSON.stringify(reply.body));
};

const readBody = async (req: IncomingMessage): Promise<unknown> => {
  const text = Buffer.concat(await req.toArray()).toString('utf8');
  if (text.length > MAX_BODY) {
    throw new SetupError('Request too large');
  }
  return JSON.parse(text) as unknown;
};

const withToken = (html: string, token: string) =>
  html.replace('</head>', `<meta name="${TOKEN_META}" content="${token}"></head>`);

export const serveReport = (options: ServeOptions): Promise<Server> => {
  const root = resolve(options.dir);
  const token = randomBytes(16).toString('hex');
  const approve = async (req: IncomingMessage, res: ServerResponse) => {
    if (!sameToken(req.headers[TOKEN_HEADER], token)) {
      send(res, { status: 403, body: { error: 'Missing or wrong token' } });
      return;
    }
    const body = await readBody(req).catch(() => null);
    const status = await readStatusData(root);
    const decide = status?.target
      ? applyDecisions({ data: status, body, env: options.env })
      : approvePages({ ...options, dir: root, body });
    const outcome = await decide.catch((error: unknown) => ({
      status: 400 as const,
      error: error instanceof Error ? error.message : String(error),
    }));
    send(res, {
      status: outcome.status,
      body: outcome.status === 200 ? { pages: outcome.pages, check: outcome.check } : outcome,
    });
  };
  const server = createServer((req, res) => {
    if (req.method === 'POST' && req.url === '/api/approve') {
      void approve(req, res);
      return;
    }
    const file = fileFor(root, req.url);
    const notFound = () => {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Not found');
    };
    if (file === null) {
      notFound();
      return;
    }
    readFile(file).then((body) => {
      res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
      res.end(file.endsWith(`${sep}index.html`) ? withToken(body.toString('utf8'), token) : body);
    }, notFound);
  });
  return listen({ server, port: options.port }).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== 'EADDRINUSE') {
      throw error;
    }
    return listen({ server, port: 0 });
  });
};

export const reportUrl = (server: Server): string => {
  const address = server.address();
  return `http://127.0.0.1:${typeof address === 'object' && address !== null ? address.port : 0}/`;
};
