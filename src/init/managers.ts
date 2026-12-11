export type ManagerName = 'pnpm' | 'npm' | 'yarn' | 'bun';

interface Manager {
  readonly lockfiles: readonly string[];
  readonly install: string;
  readonly add: string;
  readonly exec: string;
  readonly bin: string;
  readonly run: (script: string) => string;
}

export const MANAGERS: Record<ManagerName, Manager> = {
  pnpm: {
    lockfiles: ['pnpm-lock.yaml'],
    install: 'pnpm install --frozen-lockfile',
    add: 'pnpm add -D blinkplate',
    exec: 'pnpm exec',
    bin: 'pnpm',
    run: (script) => `pnpm ${script}`,
  },
  npm: {
    lockfiles: ['package-lock.json'],
    install: 'npm ci',
    add: 'npm install -D blinkplate',
    exec: 'npx',
    bin: 'npx',
    run: (script) => (script === 'start' ? 'npm start' : `npm run ${script}`),
  },
  yarn: {
    lockfiles: ['yarn.lock'],
    install: 'yarn install --immutable',
    add: 'yarn add -D blinkplate',
    exec: 'yarn',
    bin: 'yarn',
    run: (script) => `yarn ${script}`,
  },
  bun: {
    lockfiles: ['bun.lock', 'bun.lockb'],
    install: 'bun install --frozen-lockfile',
    add: 'bun add -D blinkplate',
    exec: 'bunx',
    bin: 'bunx',
    run: (script) => `bun run ${script}`,
  },
};

export const MANAGER_NAMES = Object.keys(MANAGERS) as readonly ManagerName[];
