import { STATE_ORDER } from './summary';
import type { PageGroup } from './types';
import type { Result } from '@/shared/types';

const rank = (result: Result) => STATE_ORDER.indexOf(result.state);

export const groupPages = (results: readonly Result[]): readonly PageGroup[] =>
  [...new Set(results.map((result) => result.page))]
    .map((page) => {
      const own = results.filter((result) => result.page === page);
      const worst = own.toSorted((a, b) => rank(a) - rank(b))[0] as Result;
      return {
        page,
        state: worst.state,
        ratio: Math.max(...own.map((result) => result.ratio)),
        results: own,
      };
    })
    .toSorted((a, b) => STATE_ORDER.indexOf(a.state) - STATE_ORDER.indexOf(b.state));
