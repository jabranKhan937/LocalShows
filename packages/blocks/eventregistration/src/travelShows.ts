import moment from 'moment';
import {
  getLineupNames,
  getShowDayTime,
  getShowGenres,
  getShowId,
  getTodayTime,
  isUpcomingShow,
  normalizeName,
  showAttrs,
  sortBySoonest,
} from '../../search/src/showCatalog';

/**
 * Trip logic shared by the Travel planner and its results screen: which shows
 * belong to a trip, which category they are in, and which match the user's
 * saved tastes. Filtering runs on the device over GET /get_all_show.
 */

export const ALL_CATEGORIES = 'All';

/** Trip dates are kept, and sent to the API, in this format. */
export const TRIP_DATE_FORMAT = 'MMM DD YYYY';

const DATE_FORMATS: any[] = [
  TRIP_DATE_FORMAT,
  'MM/DD/YYYY',
  'YYYY-MM-DD',
  moment.ISO_8601,
];

const parseTripDate = (value?: string | null) => {
  // Read in UTC: dates are calendar days, and local time would shift them.
  const parsed = moment.utc(value || '', DATE_FORMATS, true);
  return parsed.isValid() ? parsed.startOf('day') : null;
};

/** Any supported date as "Jan 05 2027", or '' when there is none. */
export const formatTripDate = (value?: string | null) =>
  parseTripDate(value)?.format(TRIP_DATE_FORMAT) ?? '';

export interface TripPlace {
  city?: string;
  state?: string;
  startDate?: string;
  endDate?: string;
}

export const describeTripDates = ({startDate, endDate}: TripPlace) => {
  const start = formatTripDate(startDate);
  const end = formatTripDate(endDate);
  if (start && end) {
    return start === end ? start : `${start} - ${end}`;
  }
  return start ? `From ${start}` : 'Any date';
};

export const isTripOver = (
  endDate?: string,
  now: Date = new Date(),
) => {
  const end = parseTripDate(endDate);
  return Boolean(end && end.valueOf() < getTodayTime(now));
};

/** Upcoming shows in the trip's place and dates, soonest first. */
export const filterTripShows = (
  shows: any[],
  {city, state, startDate, endDate}: TripPlace,
  now: Date = new Date(),
) => {
  const start = parseTripDate(startDate)?.valueOf() ?? -Infinity;
  const end = parseTripDate(endDate)?.valueOf() ?? Infinity;
  const wantedCity = normalizeName(city);
  const wantedState = normalizeName(state);
  return sortBySoonest(
    shows.filter(show => {
      const attrs = showAttrs(show);
      const day = getShowDayTime(show);
      return (
        isUpcomingShow(show, now) &&
        day >= start &&
        day <= end &&
        (!wantedState || normalizeName(attrs.state) === wantedState) &&
        (!wantedCity || normalizeName(attrs.city) === wantedCity)
      );
    }),
  );
};

/** "Music", "Art"… A show can have several: "Music,Art". */
export const getShowCategories = (show: any): string[] => {
  const raw = showAttrs(show).type_of_show;
  const list = Array.isArray(raw) ? raw : String(raw ?? '').split(',');
  return list
    .map((item: any) =>
      String((typeof item === 'string' ? item : item?.name) ?? '').trim(),
    )
    .filter(Boolean);
};

export const showInCategory = (show: any, category?: string) =>
  !category ||
  category === ALL_CATEGORIES ||
  getShowCategories(show).some(
    name => normalizeName(name) === normalizeName(category),
  );

export interface Tastes {
  /** Picked categories, each with the genres picked inside it. */
  categories: {name: string; genres: string[]}[];
  bands: string[];
}

const nameOf = (item: any): string =>
  String(
    (typeof item === 'string'
      ? item
      : item?.name ?? item?.attributes?.name) ?? '',
  ).trim();

/** Reads the saved tastes from GET /account_block/show_user_profile. */
export const extractTastes = (profileJson: any): Tastes => {
  const attrs = profileJson?.data?.attributes || {};
  const selection = attrs.user_selection?.data?.attributes || {};
  const asList = (value: any) => (Array.isArray(value) ? value : []);
  const categories = [
    ...asList(attrs.user_categories),
    ...asList(selection.user_categories),
    ...asList(attrs.category_subcat),
  ]
    .map((item: any) => {
      const category = item?.category ?? item;
      const genres = asList(
        category?.user_sub_categories ??
          category?.subcategories ??
          item?.sub_categories,
      );
      return {
        name: nameOf(category),
        genres: genres
          .map((genre: any) => nameOf(genre?.sub_category ?? genre))
          .filter(Boolean),
      };
    })
    .filter(category => category.name || category.genres.length > 0);
  const bands = [
    ...asList(attrs.band_artists),
    ...asList(selection.band_artists),
  ]
    .map(nameOf)
    .filter(Boolean);
  return {categories, bands};
};

export const hasTastes = (tastes?: Tastes | null) =>
  Boolean(tastes && (tastes.categories.length > 0 || tastes.bands.length > 0));

/** Short text such as "Blues, Pop +3". */
export const describeTastes = (tastes: Tastes) => {
  const names: string[] = [];
  tastes.categories.forEach(({name, genres}) =>
    names.push(...(genres.length > 0 ? genres : [name])),
  );
  names.push(...tastes.bands);
  const unique = Array.from(new Set(names));
  const extra = unique.length - 2;
  return unique.slice(0, 2).join(', ') + (extra > 0 ? ` +${extra}` : '');
};

/**
 * True when a favorite band plays, the show's genre is a saved one, or the
 * show is in a saved category and there is no genre to compare.
 */
export const matchesTastes = (show: any, tastes: Tastes) => {
  const bands = new Set(tastes.bands.map(normalizeName));
  if (getLineupNames(show).some(name => bands.has(normalizeName(name)))) {
    return true;
  }
  const genres = getShowGenres(show).map(normalizeName);
  return tastes.categories.some(category =>
    category.genres.length > 0 && genres.length > 0
      ? category.genres.some(genre => genres.includes(normalizeName(genre)))
      : showInCategory(show, category.name) && Boolean(category.name),
  );
};

/**
 * Catalog shows plus those only the travel search returned. The travel search
 * knows the signed-in user, so its like/calendar fields win.
 */
export const mergeTripShows = (catalog: any[], searched: any[]) => {
  const merged = new Map<string, any>();
  catalog.forEach(show => {
    // Posts have their own ids, which can equal a show's id.
    if (showAttrs(show).type !== 'post') {
      merged.set(getShowId(show), {...showAttrs(show), id: getShowId(show)});
    }
  });
  searched.forEach(show => {
    const id = getShowId(show);
    const known = merged.get(id);
    const attrs = showAttrs(show);
    if (!known) {
      merged.set(id, {...attrs, id});
      return;
    }
    ['like_by_me', 'likes_count', 'added_in_calendar', 'account_id'].forEach(
      field => {
        if (attrs[field] !== undefined) {
          known[field] = attrs[field];
        }
      },
    );
  });
  return Array.from(merged.values());
};

export interface TripToSave extends TripPlace {
  countryCode?: string;
  categoryId?: string | number;
  matchPreference?: boolean;
}

/** Body of POST /bx_block_eventregistration/travels. */
export const buildTripPayload = (trip: TripToSave) => ({
  travel: {
    start_date: formatTripDate(trip.startDate),
    end_date: formatTripDate(trip.endDate),
    country: trip.countryCode || 'US',
    state: trip.state,
    city: trip.city,
    // The API stores the category's id, not its name; none means "All".
    category_id: trip.categoryId ? Number(trip.categoryId) : null,
    match_preference: Boolean(trip.matchPreference),
  },
});
