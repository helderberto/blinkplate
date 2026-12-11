import { MANAGERS, MANAGER_NAMES, type ManagerName } from './managers';

export interface PackageJson {
  readonly scripts?: Readonly<Record<string, string>>;
  readonly dependencies?: Readonly<Record<string, string>>;
  readonly devDependencies?: Readonly<Record<string, string>>;
}

export interface Detection {
  readonly manager: ManagerName;
  readonly setup: string;
  readonly start: string;
  readonly startFound: boolean;
  readonly url: string;
}

const START_SCRIPTS = ['dev', 'start', 'preview'] as const;
const FRAMEWORK_PORTS = [
  ['vite', 5173],
  ['next', 3000],
  ['astro', 4321],
] as const;
const DEFAULT_PORT = 3000;
const PLACEHOLDER = '<replace with the command that starts your app>';
const PORT = /(?:--port[= ]|(?:^|\s)-p[= ]?|PORT=)(\d{2,5})\b/;

const detectManager = (files: readonly string[]): ManagerName =>
  MANAGER_NAMES.find((name) => MANAGERS[name].lockfiles.some((file) => files.includes(file))) ??
  'npm';

const guessPort = ({ script, pkg }: { script: string | undefined; pkg: PackageJson }): number => {
  const fromScript = PORT.exec(script ?? '')?.[1];
  if (fromScript !== undefined) {
    return Number(fromScript);
  }
  const dependencies = { ...pkg.dependencies, ...pkg.devDependencies };
  return FRAMEWORK_PORTS.find(([name]) => name in dependencies)?.[1] ?? DEFAULT_PORT;
};

export const detect = ({
  files,
  pkg,
}: {
  files: readonly string[];
  pkg: PackageJson;
}): Detection => {
  const manager = detectManager(files);
  const name = START_SCRIPTS.find((script) => pkg.scripts?.[script] !== undefined);
  const script = name === undefined ? undefined : pkg.scripts?.[name];
  return {
    manager,
    setup: MANAGERS[manager].install,
    start: name === undefined ? PLACEHOLDER : MANAGERS[manager].run(name),
    startFound: name !== undefined,
    url: `http://localhost:${guessPort({ script, pkg })}`,
  };
};
