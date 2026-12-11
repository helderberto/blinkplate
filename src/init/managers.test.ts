import { MANAGERS } from './managers';

describe('MANAGERS', () => {
  it('builds run forms, exec and bin prefixes per manager', () => {
    expect(MANAGERS.pnpm.run('dev')).toBe('pnpm dev');
    expect(MANAGERS.npm.run('dev')).toBe('npm run dev');
    expect(MANAGERS.npm.run('start')).toBe('npm start');
    expect(MANAGERS.yarn.run('dev')).toBe('yarn dev');
    expect(MANAGERS.bun.run('dev')).toBe('bun run dev');
    expect(MANAGERS.pnpm.exec).toBe('pnpm exec');
    expect(MANAGERS.npm.exec).toBe('npx');
    expect(MANAGERS.bun.exec).toBe('bunx');
    expect(MANAGERS.pnpm.add).toBe('pnpm add -D blinkplate');
    expect(MANAGERS.npm.add).toBe('npm install -D blinkplate');
  });
});
