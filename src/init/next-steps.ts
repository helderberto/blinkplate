import type { Detection } from './detect';
import { MANAGERS } from './managers';

export type Ci = 'github' | 'buildkite' | 'none';

export const nextSteps = ({ detection, ci }: { detection: Detection; ci: Ci }): string[] => {
  const { add, exec } = MANAGERS[detection.manager];
  return [
    ...(detection.startFound
      ? []
      : ['Set "start" in blinkplate.config.json: no dev, start or preview script found.']),
    `Install blinkplate and Chromium: ${add} && ${exec} playwright install --with-deps chromium`,
    'Add more pages to "pages" in blinkplate.config.json.',
    ...(ci === 'github'
      ? [
          'Create the label once: gh label create blinkplate-approved --description "Visual changes reviewed"',
        ]
      : []),
    ...(ci === 'none'
      ? []
      : ['Make the blinkplate job a required check in your branch protection.']),
  ];
};
