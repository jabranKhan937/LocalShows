/**
 * "Share a photo" posts, arranged for the latest posts row on Home and its
 * "See all" page.
 */
export type PhotoPostSection = 'following' | 'recommended' | 'own';

/** A post from the home feed, plus where it is listed. */
export type PhotoPost = {
  id: any;
  type: string;
  account_id: any;
  band_name?: string;
  band_profile_image?: any;
  /** The shared photo. */
  profile_image?: any;
  description?: string;
  created_at?: string;
  like_by_me?: boolean;
  likes_count?: any;
  comments_count?: any;
  state_name: string;
  section: PhotoPostSection;
};

const SECTION_ORDER: PhotoPostSection[] = ['following', 'recommended', 'own'];

const postedAt = (post: PhotoPost) => Date.parse(post.created_at || '') || 0;

/** Accounts in a "following" response, or null when the response is unusable. */
export const readFollowedAccountIds = (response: any): string[] | null =>
  Array.isArray(response?.data)
    ? response.data
        .map((item: any) => String(item?.attributes?.account_id ?? ''))
        .filter(Boolean)
    : null;

/**
 * Every photo post in the feed groups: accounts the user follows first, then
 * recommendations, then the user's own, each newest first.
 */
export const arrangePhotoPosts = (
  groups: { state_name: string; shows: any[] }[],
  followedIds: string[],
  userId: string,
): PhotoPost[] => {
  const followed = new Set(followedIds);
  const byId = new Map<string, PhotoPost>();
  groups.forEach(group => {
    group.shows.forEach(item => {
      if (item?.type !== 'post' || byId.has(String(item.id))) return;
      const accountId = String(item.account_id ?? '');
      let section: PhotoPostSection = 'recommended';
      if (accountId && accountId === userId) section = 'own';
      else if (followed.has(accountId)) section = 'following';
      byId.set(String(item.id), {
        ...item,
        state_name: group.state_name,
        section,
      });
    });
  });
  return [...byId.values()].sort(
    (a, b) =>
      SECTION_ORDER.indexOf(a.section) - SECTION_ORDER.indexOf(b.section) ||
      postedAt(b) - postedAt(a),
  );
};

/** One entry per account (its newest post), without the user's own. */
export const getLatestPostPerAccount = (posts: PhotoPost[]): PhotoPost[] => {
  const seen = new Set<string>();
  return posts.filter(post => {
    const accountId = String(post.account_id ?? '');
    if (!accountId || post.section === 'own' || seen.has(accountId)) {
      return false;
    }
    seen.add(accountId);
    return true;
  });
};
