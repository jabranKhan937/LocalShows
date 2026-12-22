/**
 * Helpers for searching the show catalog (GET /get_all_show) on the device.
 *
 * Most bands and venues on LocalShows are not user accounts: they only exist
 * inside show listings (`line_ups` holds the bands, `location` the venue). The
 * account search API can't find them, so these helpers build band and venue
 * results straight from the shows, and filter shows by place and date.
 *
 * Show dates come as UTC midnight ("2027-01-22T00:00:00.000+00:00"), so the
 * calendar day is read in UTC, the same way the rest of the app does.
 */

export type CatalogEntityKind = 'band' | 'venue';

export interface CatalogEntity {
  kind: CatalogEntityKind;
  /** Marks catalog results in lists that also hold user accounts. */
  isCatalogEntity: true;
  key: string;
  name: string;
  city: string;
  state: string;
  image: string;
  /** Upcoming shows, soonest first. */
  shows: any[];
}

export type WhenFilter = 'tonight' | 'weekend' | 'week' | 'month' | 'any';

export const WHEN_OPTIONS: { key: WhenFilter; label: string }[] = [
  { key: 'tonight', label: 'Tonight' },
  { key: 'weekend', label: 'This weekend' },
  { key: 'week', label: 'This week' },
  { key: 'month', label: 'This month' },
  { key: 'any', label: 'Any date' },
];

const DAY_MS = 24 * 60 * 60 * 1000;

export const showAttrs = (show: any) => show?.attributes || show || {};

const text = (value: unknown) =>
  typeof value === 'string' ? value.trim() : '';

export const normalizeName = (value: unknown) =>
  text(value).toLowerCase().replace(/\s+/g, ' ');

export const getShowId = (show: any) =>
  String(show?.id ?? show?.attributes?.id ?? '');

/** /get_all_show returns { data: [ { <State>: [shows] } ] }; lists each once. */
export const flattenCatalog = (json: any): any[] => {
  const out: any[] = [];
  const visit = (value: any) => {
    if (Array.isArray(value)) {
      value.forEach(visit);
    } else if (value && typeof value === 'object') {
      if (value.id !== undefined || value.attributes) {
        out.push(value);
      } else {
        Object.values(value).forEach(visit);
      }
    }
  };
  visit(json?.data ?? json);
  // Posts and shows have separate ids, so the type is part of the key.
  const seen = new Set<string>();
  return out.filter(show => {
    const id = getShowId(show);
    const key = `${showAttrs(show).type || ''}:${id}`;
    if (!id || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

export const getLineupNames = (show: any): string[] => {
  const raw = showAttrs(show).line_ups;
  const list = typeof raw === 'string' ? raw.split(',') : Array.isArray(raw) ? raw : [];
  const names = list
    .map((item: any) =>
      text(typeof item === 'string' ? item : item?.name ?? item?.band_name),
    )
    .filter(Boolean);
  const bandName = text(showAttrs(show).band_name);
  if (bandName && !names.some(n => normalizeName(n) === normalizeName(bandName))) {
    names.unshift(bandName);
  }
  return names;
};

export const getVenueName = (show: any) => text(showAttrs(show).location);

export const getShowGenres = (show: any): string[] => {
  const genre = showAttrs(show).genre;
  if (typeof genre === 'string') {
    return genre.trim() ? [genre.trim()] : [];
  }
  if (Array.isArray(genre)) {
    return genre
      .map((g: any) => text(typeof g === 'string' ? g : g?.name ?? g?.attributes?.name))
      .filter(Boolean);
  }
  return [];
};

export const getShowImage = (show: any) => {
  const a = showAttrs(show);
  const media = Array.isArray(a.images_and_videos) ? a.images_and_videos[0] : '';
  const pick = (v: any) => (typeof v === 'string' ? v : v?.url || v?.uri || '');
  return text(pick(a.profile_image)) || text(pick(a.band_profile_image)) || text(pick(media));
};

/** Start of the show's calendar day (UTC), or NaN when it has no date. */
export const getShowDayTime = (show: any) => {
  const a = showAttrs(show);
  const raw = a.date_of_the_show || a.show_date || a.date;
  const t = new Date(typeof raw === 'string' ? raw : '').getTime();
  if (Number.isNaN(t)) return NaN;
  const d = new Date(t);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
};

/** Today's calendar day as a UTC midnight timestamp (local date). */
export const getTodayTime = (now: Date = new Date()) =>
  Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

export const isUpcomingShow = (show: any, now: Date = new Date()) => {
  const a = showAttrs(show);
  // The catalog also returns posts (photos); only shows are listed.
  if (a.type === 'post' || show?.type === 'post') return false;
  if (a.is_canceled === true) return false;
  const day = getShowDayTime(show);
  return !Number.isNaN(day) && day >= getTodayTime(now);
};

export const matchesWhen = (show: any, when: WhenFilter, now: Date = new Date()) => {
  if (when === 'any') return true;
  const day = getShowDayTime(show);
  if (Number.isNaN(day)) return false;
  const today = getTodayTime(now);
  if (day < today) return false;
  if (when === 'tonight') return day === today;
  const weekday = new Date(today).getUTCDay(); // 0 = Sunday
  if (when === 'weekend') {
    // Coming Friday to Sunday; from today if the weekend has already started.
    const inWeekend = weekday === 0 || weekday >= 5;
    const start = inWeekend ? today : today + (5 - weekday) * DAY_MS;
    const end = weekday === 0 ? today : today + (7 - weekday) * DAY_MS;
    return day >= start && day <= end;
  }
  if (when === 'week') return day < today + 7 * DAY_MS;
  return day < today + 31 * DAY_MS; // month
};

export const sortBySoonest = (shows: any[]) =>
  [...shows].sort((x, y) => {
    const a = getShowDayTime(x);
    const b = getShowDayTime(y);
    if (Number.isNaN(a)) return 1;
    if (Number.isNaN(b)) return -1;
    return a - b;
  });

/** Distance in miles between two coordinates (haversine). */
export const distanceMiles = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 3958.8 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
};

export const getShowDistance = (show: any, lat?: number | null, lon?: number | null) => {
  const a = showAttrs(show);
  const sLat = Number(a.lat ?? a.latitude);
  const sLon = Number(a.long ?? a.lng ?? a.longitude);
  if (
    lat === null || lat === undefined || lon === null || lon === undefined ||
    (lat === 0 && lon === 0) ||
    !Number.isFinite(sLat) || !Number.isFinite(sLon) || (sLat === 0 && sLon === 0)
  ) {
    return null;
  }
  return distanceMiles(lat, lon, sLat, sLon);
};

export const showMatchesGenre = (show: any, genre: string) => {
  const target = normalizeName(genre);
  if (!target) return false;
  return getShowGenres(show).some(g => {
    const n = normalizeName(g);
    return n === target || n.includes(target) || target.includes(n);
  });
};

/** Groups upcoming shows into bands (from line_ups) or venues (from location). */
export const groupShows = (shows: any[], kind: CatalogEntityKind): CatalogEntity[] => {
  const groups = new Map<string, CatalogEntity>();
  sortBySoonest(shows).forEach(show => {
    const names = kind === 'band' ? getLineupNames(show) : [getVenueName(show)];
    const a = showAttrs(show);
    names.forEach(name => {
      const key = normalizeName(name);
      if (!key) return;
      let entity = groups.get(key);
      if (!entity) {
        entity = {
          kind,
          isCatalogEntity: true,
          key: `${kind}:${key}`,
          name,
          city: text(a.city),
          state: text(a.state),
          image: getShowImage(show),
          shows: [],
        };
        groups.set(key, entity);
      }
      if (!entity.shows.some(s => getShowId(s) === getShowId(show))) {
        entity.shows.push(show);
      }
      if (!entity.image) entity.image = getShowImage(show);
    });
  });
  return Array.from(groups.values());
};

/**
 * Bands or venues from the catalog whose name contains the query, most shows
 * first. `excludeNames` drops entities that are already listed as accounts.
 */
export const searchCatalogEntities = (
  shows: any[],
  kind: CatalogEntityKind,
  query: string,
  excludeNames: Set<string> = new Set(),
) => {
  const needle = normalizeName(query);
  if (!needle) return [];
  const upcoming = shows.filter(show => isUpcomingShow(show));
  return groupShows(upcoming, kind)
    .filter(e => normalizeName(e.name).includes(needle) && !excludeNames.has(normalizeName(e.name)))
    .sort((x, y) => {
      const xStarts = normalizeName(x.name).startsWith(needle) ? 0 : 1;
      const yStarts = normalizeName(y.name).startsWith(needle) ? 0 : 1;
      return xStarts - yStarts || y.shows.length - x.shows.length;
    });
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** "Tonight", or "Fri, Jan 22". */
export const formatShowDay = (show: any, now: Date = new Date()) => {
  const day = getShowDayTime(show);
  if (Number.isNaN(day)) return '';
  if (day === getTodayTime(now)) return 'Tonight';
  const d = new Date(day);
  return `${WEEKDAYS[d.getUTCDay()]}, ${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}`;
};

export const describeEntity = (entity: CatalogEntity) => {
  const count = entity.shows.length;
  const countLabel = `${count} upcoming show${count === 1 ? '' : 's'}`;
  const next = entity.shows[0];
  if (entity.kind === 'venue') {
    const place = [entity.city, entity.state].filter(Boolean).join(', ');
    return [place, countLabel].filter(Boolean).join(' · ');
  }
  const nextLabel = next ? `Next: ${formatShowDay(next)}${getVenueName(next) ? ` at ${getVenueName(next)}` : ''}` : '';
  return [countLabel, nextLabel].filter(Boolean).join(' · ');
};
