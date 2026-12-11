import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { serveReport } from './open';
import { freePort, it } from '@/test-support';

describe('serveReport', () => {
  it('serves the report folder and nothing outside it', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'index.html'), '<h1>report</h1>');
    const port = await freePort();

    const server = await serveReport({ dir: tempDir, port });
    const index = await fetch(`http://127.0.0.1:${port}/`);
    const outside = await fetch(`http://127.0.0.1:${port}/..%2f..%2fetc%2fpasswd`);
    server.close();

    expect(index.status).toBe(200);
    expect(index.headers.get('content-type')).toContain('text/html');
    expect(await index.text()).toBe('<h1>report</h1>');
    expect(outside.status).toBe(404);
  });
});
