/**
 * Where a show's page presents the account that posted it. The poster's logo,
 * profile link and Follow button go in that one place, so that they never look
 * like they belong to a venue which did not post the show:
 *  - 'venue':    a venue posted it, so they are in the Venue card
 *  - 'lineup':   a band on the bill posted it, so they are on its lineup row
 *  - 'postedBy': a label, promoter or agency (or anyone else) posted it, so
 *                they are in a separate "Posted by" row
 *  - 'none':     the show has no poster account
 */
export type PosterPlacement = 'venue' | 'lineup' | 'postedBy' | 'none';

const VENUE_TYPES = [
  'venue',
  'club',
  'theater',
  'museum',
  'bar',
  'gallery',
  'casino',
  'cabaret',
  'record_store',
];
const BAND_TYPES = ['band', 'artist'];

/** The API uses both "Record_Label" and "Record Label". */
const normalizeType = (accountType?: string | null) =>
  String(accountType || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');

export const isVenueAccountType = (accountType?: string | null) =>
  VENUE_TYPES.includes(normalizeType(accountType));

export const getPosterPlacement = (poster: {
  accountId?: string;
  accountType?: string | null;
  isInLineup: boolean;
}): PosterPlacement => {
  if (!poster.accountId) return 'none';
  if (isVenueAccountType(poster.accountType)) return 'venue';
  if (
    poster.isInLineup &&
    BAND_TYPES.includes(normalizeType(poster.accountType))
  ) {
    return 'lineup';
  }
  return 'postedBy';
};
