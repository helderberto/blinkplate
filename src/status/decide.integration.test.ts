import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';

import { decideCommand } from './decide';
import { renderState } from './state';
import { EXIT } from '@/shared/constants';
import { it } from '@/test-support';

const API = 'https://api.example.test';
const server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

const state = { sha: 'sha1', pages: ['home', 'pricing'], broken: [] };

interface Scenario {
  readonly body: string;
  readonly permission?: string;
  readonly head?: string;
  readonly author?: { readonly login: string; readonly type: string };
}

const run = async (tempDir: string, scenario: Scenario) => {
  const statuses: { sha: string; body: Record<string, string> }[] = [];
  const lines: string[] = [];
  await writeFile(
    join(tempDir, 'event.json'),
    JSON.stringify({
      action: 'edited',
      issue: { number: 3 },
      comment: {
        body: scenario.body,
        html_url: 'https://github.test/c/1',
        user: scenario.author ?? { login: 'github-actions[bot]', type: 'Bot' },
      },
      sender: { login: 'ana' },
    }),
  );
  server.use(
    http.get(`${API}/repos/acme/web/collaborators/:user/permission`, ({ params }) =>
      HttpResponse.json({
        permission: params['user'] === 'ana' ? (scenario.permission ?? 'write') : 'read',
      }),
    ),
    http.get(`${API}/repos/acme/web/pulls/3`, () =>
      HttpResponse.json({ head: { sha: scenario.head ?? 'sha1' } }),
    ),
    http.post(`${API}/repos/acme/web/statuses/:sha`, async ({ request, params }) => {
      statuses.push({
        sha: String(params['sha']),
        body: (await request.json()) as Record<string, string>,
      });
      return HttpResponse.json({}, { status: 201 });
    }),
  );
  const code = await decideCommand({
    env: {
      GITHUB_TOKEN: 'tok',
      GITHUB_REPOSITORY: 'acme/web',
      GITHUB_API_URL: API,
      GITHUB_EVENT_PATH: join(tempDir, 'event.json'),
    },
    log: (line) => lines.push(line) > 0,
  });
  return { code, statuses, lines };
};

const ticked = (...labels: string[]) =>
  labels.reduce(
    (body, label) => body.replace(`- [ ] ${label}\n`, `- [x] ${label}\n`),
    `report\n${renderState(state)}`,
  );

describe('decideCommand', () => {
  it('sets the named context for a comment from a named run', async ({ tempDir }) => {
    const body = `report\n${renderState({ ...state, name: 'web' })}`
      .replace('- [ ] Approve home\n', '- [x] Approve home\n')
      .replace('- [ ] Approve pricing\n', '- [x] Approve pricing\n');

    const { statuses } = await run(tempDir, { body });

    expect(statuses).toMatchObject([{ body: { state: 'success', context: 'blinkplate/web' } }]);
  });

  it('does nothing and says so when the comment has no blinkplate state', async ({ tempDir }) => {
    const { code, statuses, lines } = await run(tempDir, { body: 'lgtm' });

    expect(code).toBe(EXIT.ok);
    expect(statuses).toEqual([]);
    expect(lines).toHaveLength(1);
  });

  it('does nothing when the editor cannot write to the repository', async ({ tempDir }) => {
    const { code, statuses } = await run(tempDir, {
      body: ticked('Approve home', 'Approve pricing'),
      permission: 'read',
    });

    expect(code).toBe(EXIT.ok);
    expect(statuses).toEqual([]);
  });

  it('ignores a look-alike comment written by someone who cannot write', async ({ tempDir }) => {
    const { code, statuses } = await run(tempDir, {
      body: ticked('Approve home', 'Approve pricing'),
      author: { login: 'mallory', type: 'User' },
    });

    expect(code).toBe(EXIT.ok);
    expect(statuses).toEqual([]);
  });

  it('accepts a comment written by a user who can write', async ({ tempDir }) => {
    const { statuses } = await run(tempDir, {
      body: ticked('Approve home', 'Approve pricing'),
      author: { login: 'ana', type: 'User' },
    });

    expect(statuses[0]?.body).toMatchObject({ state: 'success' });
  });

  it('ignores a comment from an older commit', async ({ tempDir }) => {
    const { statuses } = await run(tempDir, {
      body: ticked('Approve home', 'Approve pricing'),
      head: 'sha2',
    });

    expect(statuses).toEqual([]);
  });

  it('passes the check once every page is approved, on the marker sha', async ({ tempDir }) => {
    const { statuses } = await run(tempDir, { body: ticked('Approve home', 'Approve pricing') });

    expect(statuses).toEqual([
      {
        sha: 'sha1',
        body: {
          state: 'success',
          context: 'blinkplate',
          description: 'All changes approved',
          target_url: 'https://github.test/c/1',
        },
      },
    ]);
  });

  it('stays pending while a page is undecided', async ({ tempDir }) => {
    const { statuses } = await run(tempDir, { body: ticked('Approve home') });

    expect(statuses[0]?.body).toMatchObject({
      state: 'pending',
      description: '1 change awaits review',
    });
  });

  it('fails the check when any page is rejected', async ({ tempDir }) => {
    const { statuses } = await run(tempDir, { body: ticked('Approve home', 'Reject pricing') });

    expect(statuses[0]?.body).toMatchObject({
      state: 'failure',
      description: 'Rejected: pricing',
    });
  });

  it('lets Reject win when both boxes are ticked for a page', async ({ tempDir }) => {
    const { statuses } = await run(tempDir, {
      body: ticked('Approve home', 'Reject home', 'Approve pricing'),
    });

    expect(statuses[0]?.body).toMatchObject({ state: 'failure', description: 'Rejected: home' });
  });

  it('keeps a broken page failing however the boxes are ticked', async ({ tempDir }) => {
    const body = `${renderState({ ...state, broken: ['cart'] }).replaceAll('[ ] Approve', '[x] Approve')}`;

    const { statuses } = await run(tempDir, { body });

    expect(statuses[0]?.body).toMatchObject({ state: 'failure', description: 'Broken: cart' });
  });

  it('asks for the event file when it is missing', async () => {
    await expect(decideCommand({ env: {}, log: () => true })).rejects.toThrow(/GITHUB_EVENT_PATH/);
  });
});
