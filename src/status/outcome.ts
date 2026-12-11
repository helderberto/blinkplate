import type { CheckOutcome, Decisions } from './types';

const awaiting = (count: number) =>
  count === 1 ? '1 change awaits review' : `${count} changes await review`;

export const outcomeOf = ({ pages, broken, approved, rejected }: Decisions): CheckOutcome => {
  if (broken.length > 0) {
    return { state: 'failure', description: `Broken: ${broken.join(', ')}` };
  }
  if (rejected.length > 0) {
    return { state: 'failure', description: `Rejected: ${rejected.join(', ')}` };
  }
  const open = pages.filter((page) => !approved.includes(page));
  if (open.length > 0) {
    return { state: 'pending', description: awaiting(open.length) };
  }
  return {
    state: 'success',
    description: pages.length > 0 ? 'All changes approved' : 'No changes to review',
  };
};
