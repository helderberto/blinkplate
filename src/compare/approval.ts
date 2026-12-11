export type ApprovedPage = (page: string) => boolean;

const EVERYTHING = ['yes', 'all', '1'];

export const NOT_APPROVED: ApprovedPage = () => false;

export const approvedPages = (values: readonly string[]): ApprovedPage => {
  const names = values
    .flatMap((value) => value.split(','))
    .map((name) => name.trim())
    .filter((name) => name !== '');
  const everything = names.some((name) => EVERYTHING.includes(name.toLowerCase()));
  return (page) => everything || names.includes(page);
};
