import { readFile } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.md': 'text/markdown; charset=utf-8',
  '.json': 'application/json',
};

const fileFor = (root: string, url: string | undefined) => {
  const path = decodeURIComponent(new URL(url ?? '/', 'http://report').pathname);
  const file = resolve(root, `.${path.endsWith('/') ? `${path}index.html` : path}`);
  return file.startsWith(`${root}${sep}`) ? file : null;
};

export const serveReport = (options: { dir: string; port: number }): Promise<Server> => {
  const root = resolve(options.dir);
  const server = createServer((req, res) => {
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
      res.end(body);
    }, notFound);
  });
  return new Promise((done) => {
    server.listen(options.port, '127.0.0.1', () => done(server));
  });
};
