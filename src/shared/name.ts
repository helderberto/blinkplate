import { SetupError } from './errors';

export const NAME = /^[\w-]+$/;

export const parseName = (value: string | undefined): string | undefined => {
  if (value !== undefined && !NAME.test(value)) {
    throw new SetupError(`--name "${value}" may only hold letters, digits, - and _`);
  }
  return value;
};

export const contextFor = (name: string | undefined): string =>
  name === undefined ? 'blinkplate' : `blinkplate/${name}`;

export const markerFor = (name: string | undefined): string =>
  name === undefined ? '<!-- blinkplate -->' : `<!-- blinkplate:${name} -->`;

export const artifactFor = (name: string | undefined): string =>
  name === undefined ? 'blinkplate-report' : `blinkplate-report-${name}`;
